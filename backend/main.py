from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import time

app = FastAPI(title="WorkBridge API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Models ---
class DeliverableItem(BaseModel):
    id: str
    text: str
    completed: bool = False


class OpportunityCreate(BaseModel):
    title: str
    category: str
    employerName: str
    description: str
    skills: List[str]
    compensation: str
    duration: str
    estimatedHours: int = 4
    deadline: str
    workMode: str = "Remote"
    location: str = "Remote"
    availableDaysNeeded: List[str] = ["Sat"]
    deliverables: List[DeliverableItem] = []
    aiStructured: bool = False


class Opportunity(OpportunityCreate):
    id: str
    employerVerified: bool = True
    status: str = "open"
    paymentStatus: str = "escrow"
    assignedStudentId: Optional[str] = None


class StructurePrompt(BaseModel):
    prompt: str


class ServiceCreate(BaseModel):
    studentId: str
    studentName: str
    title: str
    description: str
    skills: List[str]
    pricing: str
    deliveryTime: str = "3 days"


class AcademicRequestCreate(BaseModel):
    requesterName: str
    subject: str
    topic: str
    preferredTime: str
    budget: str
    description: str


# --- In-Memory Store (seeded) ---
DB = {
    "opportunities": [
        {
            "id": "opp-1",
            "title": "Python Data Cleaning – Startup Project",
            "category": "Startup & Company Projects",
            "employerName": "FinPulse Analytics",
            "employerVerified": True,
            "description": "Clean and normalize 12,000 rows of customer transaction CSVs using Python/Pandas.",
            "skills": ["Python", "Pandas", "Data Cleaning"],
            "compensation": "₹2,800",
            "duration": "3 days",
            "estimatedHours": 3,
            "deadline": "Next Week",
            "workMode": "Remote",
            "location": "Remote",
            "availableDaysNeeded": ["Sat"],
            "deliverables": [
                {"id": "d1", "text": "Python cleaning script (.py)", "completed": False},
                {"id": "d2", "text": "Cleaned CSV output", "completed": False},
            ],
            "status": "open",
            "paymentStatus": "escrow",
            "aiStructured": True,
        }
    ],
    "passport": [],
    "services": [],
    "academic": [],
    "hackathons": [
        {
            "id": "hack-1",
            "title": "Inceptix 2.0 – AI & Future of Work Hackathon",
            "organizer": "Inceptix Innovation Lab",
            "date": "Jan 18–19, 2027",
            "mode": "Hybrid",
            "prizePool": "₹1,50,000",
            "tracks": ["AI Agents", "FinTech", "EdTech"],
            "teamSize": "2–4 Members",
            "registered": False,
        }
    ],
    "volunteers": [
        {
            "id": "vol-1",
            "eventName": "Bengaluru AI & SaaS Summit 2026",
            "organizer": "TechPulse Events",
            "role": "Registration Desk & Speaker Coordination",
            "date": "This Saturday, 9:00 AM – 5:00 PM",
            "location": "Indiranagar Convention Center",
            "stipend": "₹1,200 / day",
            "hours": "8 hrs",
            "applied": False,
        }
    ],
}


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "WorkBridge FastAPI Backend"}


@app.post("/api/ai/structure-task")
def structure_task(body: StructurePrompt):
    lower = body.prompt.lower()
    if "excel" in lower or "record" in lower or "data" in lower:
        return {
            "title": "Excel Records & Data Organization Assistant",
            "category": "One-Time Tasks & Freelance Work",
            "skills": ["Excel", "Data Entry", "Spreadsheet Formatting"],
            "duration": "5 days",
            "estimatedHours": 6,
            "deliverables": [
                "Clean and categorized Excel workbook",
                "Summary pivot/totals sheet for sales & records",
                "Error-checked entries with consistent formatting",
            ],
            "compensation": "₹1,500",
            "deadline": "In 5 days",
        }
    if "react" in lower or "website" in lower or "frontend" in lower:
        return {
            "title": "Responsive Frontend Web Development",
            "category": "Startup & Company Projects",
            "skills": ["React", "TypeScript", "Tailwind CSS"],
            "duration": "1 week",
            "estimatedHours": 10,
            "deliverables": [
                "Responsive landing & dashboard pages",
                "Clean, documented React components",
            ],
            "compensation": "₹4,500",
            "deadline": "Next Friday",
        }
    return {
        "title": body.prompt[:48].strip() or "Flexible Task Assignment",
        "category": "One-Time Tasks & Freelance Work",
        "skills": ["Communication", "Organization", "Digital Tools"],
        "duration": "3 days",
        "estimatedHours": 4,
        "deliverables": ["Completed primary task output as briefed"],
        "compensation": "₹1,000",
        "deadline": "In 3 days",
    }


@app.get("/api/opportunities")
def list_opportunities():
    return DB["opportunities"]


@app.post("/api/opportunities")
def create_opportunity(opp: OpportunityCreate):
    new_opp = opp.model_dump()
    new_opp["id"] = f"opp-{int(time.time() * 1000)}"
    new_opp["employerVerified"] = True
    new_opp["status"] = "open"
    new_opp["paymentStatus"] = "escrow"
    DB["opportunities"].insert(0, new_opp)
    return new_opp


@app.post("/api/opportunities/{opp_id}/accept")
def accept_opportunity(opp_id: str, student_id: str = "stu-1"):
    for opp in DB["opportunities"]:
        if opp["id"] == opp_id:
            opp["status"] = "in_progress"
            opp["assignedStudentId"] = student_id
            opp["paymentStatus"] = "escrow"
            return opp
    raise HTTPException(status_code=404, detail="Opportunity not found")


@app.post("/api/opportunities/{opp_id}/submit")
def submit_opportunity(opp_id: str):
    for opp in DB["opportunities"]:
        if opp["id"] == opp_id:
            opp["status"] = "submitted"
            return opp
    raise HTTPException(status_code=404, detail="Opportunity not found")


@app.post("/api/opportunities/{opp_id}/complete")
def complete_opportunity(opp_id: str):
    for opp in DB["opportunities"]:
        if opp["id"] == opp_id:
            opp["status"] = "completed"
            opp["paymentStatus"] = "paid"
            passport_entry = {
                "id": f"pass-{int(time.time() * 1000)}",
                "studentId": opp.get("assignedStudentId", "stu-1"),
                "taskTitle": opp["title"],
                "employerName": opp["employerName"],
                "category": opp["category"],
                "skillsDemonstrated": opp["skills"],
                "completionDate": "Today",
                "feedback": "Verified completion!",
                "verified": True,
            }
            DB["passport"].insert(0, passport_entry)
            return {"opportunity": opp, "passportEntry": passport_entry}
    raise HTTPException(status_code=404, detail="Opportunity not found")


@app.get("/api/passport/{student_id}")
def get_passport(student_id: str):
    return [p for p in DB["passport"] if p["studentId"] == student_id]


@app.get("/api/services")
def list_services():
    return DB["services"]


@app.post("/api/services")
def create_service(srv: ServiceCreate):
    item = srv.model_dump()
    item["id"] = f"srv-{int(time.time() * 1000)}"
    item["rating"] = 5.0
    DB["services"].insert(0, item)
    return item


@app.get("/api/academic")
def list_academic():
    return DB["academic"]


@app.post("/api/academic")
def create_academic(req: AcademicRequestCreate):
    item = req.model_dump()
    item["id"] = f"acad-{int(time.time() * 1000)}"
    item["status"] = "open"
    DB["academic"].insert(0, item)
    return item


@app.post("/api/academic/{req_id}/match")
def match_academic(req_id: str, tutor_name: str = "Triveni"):
    for req in DB["academic"]:
        if req["id"] == req_id:
            req["status"] = "matched"
            req["matchedTutorName"] = tutor_name
            return req
    raise HTTPException(status_code=404, detail="Academic request not found")


@app.get("/api/hackathons")
def list_hackathons():
    return DB["hackathons"]


@app.post("/api/hackathons/{hack_id}/register")
def register_hackathon(hack_id: str):
    for h in DB["hackathons"]:
        if h["id"] == hack_id:
            h["registered"] = not h["registered"]
            return h
    raise HTTPException(status_code=404, detail="Hackathon not found")


@app.get("/api/volunteers")
def list_volunteers():
    return DB["volunteers"]


@app.post("/api/volunteers/{vol_id}/apply")
def apply_volunteer(vol_id: str):
    for v in DB["volunteers"]:
        if v["id"] == vol_id:
            v["applied"] = not v["applied"]
            return v
    raise HTTPException(status_code=404, detail="Volunteer event not found")

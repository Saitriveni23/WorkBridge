'use client';
import {useState} from 'react';
import {demoApi} from '@/lib/account';

export default function DemoLogin(){
  const [message,setMessage]=useState('');
  return <main className="min-h-screen bg-[#F5F2EB] px-4 py-16 text-[#18221E]">
    <form className="mx-auto grid max-w-md gap-5 rounded-3xl border border-stone-200 bg-white p-8 text-sm shadow-sm"
      onSubmit={async e=>{
        e.preventDefault();
        const data=new FormData(e.currentTarget);
        if(location.hostname!=='localhost') return setMessage('Use localhost for demo accounts.');
        setMessage('Signing in…');
        try{
          const r=await fetch(demoApi+'/demo/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(data))});
          if(!r.ok) return setMessage('Check your demo email and password.');
          sessionStorage.setItem('workbridge-demo',JSON.stringify(await r.json()));
          location.replace(location.hash==='#events'?'/#events':'/');
        }catch{setMessage('Start the local demo server with python demo.py from backend.');}
      }}>
      <h1 className="text-2xl font-bold">WorkBridge demo</h1>
      <p>Use one tab per role. These test accounts share a separate local workspace.</p>
      <label>Email<input required name="email" type="email" autoComplete="username" className="mt-1 w-full rounded-xl border border-stone-300 p-3"/></label>
      <label>Password<input required name="password" type="password" autoComplete="current-password" className="mt-1 w-full rounded-xl border border-stone-300 p-3"/></label>
      <button disabled={message==='Signing in…'} className="rounded-full bg-[#0F352B] p-3 font-semibold text-white">Sign in to demo</button>
      <p role="status">{message}</p>
    </form>
  </main>
}

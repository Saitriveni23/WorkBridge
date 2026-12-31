import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateWorkFit,structureTask} from './src/lib/workfit.ts';

test('draft respects the explicit budget, schedule and mode',()=>{
  const draft=structureTask('Python data cleanup on Mondays for INR 3000, 6 hours hybrid by 2030-03-15');
  assert.equal(draft.compensation,'INR 3000');
  assert.equal(draft.estimatedHours,6);
  assert.equal(draft.deadline,'2030-03-15');
  assert.equal(draft.workMode,'Hybrid');
  assert.deepEqual(draft.days,['Mon']);
  assert.ok(draft.skills.includes('Python'));
  assert.deepEqual(structureTask('Build a website').days,[]);
});

test('availability and elapsed deadlines reduce fit, Java differs from JavaScript',()=>{
  const person={skills:['Java'],availableDays:['Sat'],weeklyCapacityHours:12,currentWorkloadHours:0,
    preferredCategories:[],workModePreference:'Hybrid'};
  const job={skills:['Java'],availableDaysNeeded:['Sat'],estimatedHours:6,deadline:'2099-01-01'};
  const score=calculateWorkFit(person,job);
  assert.equal(score.skillScore,100);
  assert.equal(calculateWorkFit(person,{...job,skills:['JavaScript']}).skillScore,0);
  assert.ok(calculateWorkFit({...person,currentWorkloadHours:12},job).totalScore<score.totalScore);
  assert.equal(calculateWorkFit(person,{...job,deadline:'2000-01-01'}).deadlineScore,0);
});

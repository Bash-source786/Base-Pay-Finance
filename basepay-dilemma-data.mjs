// One source of truth for the Daily Dilemma question bank and UK rollover.
// Imported by both the browser experience and the Cloudflare metadata Worker.

export const BASEPAY_DILEMMAS = Object.freeze([
  Object.freeze({q:'You get £200 birthday money. Save it or upgrade your phone?',a:'Save',b:'Upgrade',penny:'Future you has entered the chat.'}),
  Object.freeze({q:'Trainers drop today. Buy now, pay later — or wait until payday?',a:'Buy now, pay later',b:'Wait',penny:'The trainers will still exist. So will the bill.'}),
  Object.freeze({q:'Your mate swears a crypto coin will double by Friday. £20 in?',a:'Put £20 in',b:'Pass',penny:'A tip is not a plan.'}),
  Object.freeze({q:'Extra Saturday shift or revision before mocks?',a:'Take the shift',b:'Revise',penny:'Time is the first budget.'}),
  Object.freeze({q:'£50 Christmas money: driving lessons fund or January sales?',a:'Driving lessons',b:'January sales',penny:'January you is watching.'}),
  Object.freeze({q:'Group chat wants a £35 meal. You have £40 for the week.',a:'Go',b:'Suggest somewhere cheaper',penny:'Saying the plan out loud is a money skill.'}),
  Object.freeze({q:'Your first payslip is £86 less than expected. What next?',a:'Check deductions',b:'Assume it is right',penny:'Payslips reward the nosy.'}),
  Object.freeze({q:'£15 game skin today or £15 towards concert tickets?',a:'Game skin',b:'Concert tickets',penny:'One lasts a match. One lasts a memory.'}),
  Object.freeze({q:'Your savings hit £100. Keep going or celebrate with £20?',a:'Keep saving',b:'Celebrate with £20',penny:'Milestones can have cake. Small cake.'}),
  Object.freeze({q:'Student finance lands. Big night out or spread it across term?',a:'Big night out',b:'Spread it across term',penny:'Week nine sends its regards.'}),
  Object.freeze({q:'Your phone screen cracks. Repair for £90 or replace on contract?',a:'Repair',b:'Replace on contract',penny:'Monthly payments love a cracked screen.'}),
  Object.freeze({q:'Everyone is buying festival tickets. Emergency fund or FOMO?',a:'Build the fund',b:'Buy the ticket',penny:'FOMO is expensive. So is missing out.'}),
  Object.freeze({q:'You receive an unexpected £100. What is your first move?',a:'Check upcoming costs',b:'Spend it straight away',penny:'A pause is a money move.'}),
  Object.freeze({q:'A subscription you barely use renews tomorrow. What do you do?',a:'Cancel or review it',b:'Leave it running',penny:'Small payments still count.'})
]);

export function getActiveBasePayDilemmaDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(now);
  const get = type => parts.find(part => part.type === type)?.value;
  const date = new Date(Date.UTC(Number(get('year')), Number(get('month')) - 1, Number(get('day'))));
  if (Number(get('hour')) < 7) date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

export function normalizeBasePayDilemmaDate(requestedDate, activeDate = getActiveBasePayDilemmaDate()) {
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(requestedDate || '')) return activeDate;
  const parsed = new Date(requestedDate + 'T00:00:00Z');
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== requestedDate) return activeDate;
  return requestedDate <= activeDate ? requestedDate : activeDate;
}

export function getBasePayDilemmaForDate(dateKey) {
  const index = Math.floor(Date.parse(dateKey + 'T00:00:00Z') / 86400000);
  return BASEPAY_DILEMMAS[((index % BASEPAY_DILEMMAS.length) + BASEPAY_DILEMMAS.length) % BASEPAY_DILEMMAS.length];
}

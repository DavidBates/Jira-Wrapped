import { ARCHETYPE_PORTRAITS } from '../lib/archetypePortraits';
import type { PersonaResult } from '../types/jira';
import { ArchetypeMascot, ChapterMascot } from './ChapterMascots';

const CHAPTER_LABELS = ['YEAR IN TICKETS', 'CLOSED & DELIVERED', 'STILL HERE', 'COMMENT SECTION', 'IN THE GROOVE', 'BOARD HOPPER', 'PERSONAL BEST', 'PERSONA UNLOCKED', 'RECEIPTS INCLUDED'];

/** Vector puppets keep the recap sharp at any size and let each limb move independently. */
export function TicketMascot({ sleepy = false, label = 'DONE', variant = 0 }: { sleepy?: boolean; label?: string; variant?: number }) {
  if (sleepy) return <SurvivorMascot label={label} />;
  return (
    <div className={`ticket-entrance ${sleepy ? 'entrance-sleepy' : ''}`}><svg className={`ticket-puppet ${sleepy ? 'ticket-sleepy' : 'ticket-happy'}`} viewBox="0 0 360 330" fill="none" aria-hidden="true">
      <ellipse cx="180" cy="303" rx="115" ry="12" fill="currentColor" opacity=".13" />
      <g className="ticket-legs" stroke="#191923" strokeWidth="12" strokeLinecap="round">
        <path d="M135 226 Q130 265 105 281M222 226 Q230 260 253 279" />
        <path d="M80 287 Q103 266 125 287M234 288 Q254 266 279 288" strokeWidth="23" />
      </g>
      <g className="ticket-arm" stroke="#191923" strokeWidth="11" strokeLinecap="round">
        <path d={sleepy ? 'M80 166 Q40 195 65 216' : 'M80 166 Q30 155 44 104'} />
        <circle cx={sleepy ? 65 : 44} cy={sleepy ? 216 : 100} r="15" fill="#fff9e8" strokeWidth="5" />
      </g>
      <g className="ticket-wave" stroke="#191923" strokeWidth="11" strokeLinecap="round">
        <path d={sleepy ? 'M280 166 Q314 200 294 219' : 'M280 166 Q327 145 309 91'} />
        <circle cx={sleepy ? 294 : 309} cy={sleepy ? 219 : 88} r="15" fill="#fff9e8" strokeWidth="5" />
      </g>
      <path d="M84 55 H276 Q288 55 288 68 V107 C260 107 260 143 288 143 V219 Q288 236 272 236 H88 Q72 236 72 220 V143 C100 143 100 107 72 107 V69 Q72 55 84 55Z" fill={variant % 2 ? '#b5adff' : '#fff9e8'} stroke="#191923" strokeWidth="5" />
      <path d="M91 92H266" stroke="#191923" strokeWidth="2" strokeDasharray="5 6" opacity=".35" />
      <text x="180" y="80" textAnchor="middle" fill="#191923" fontSize="14" fontFamily="monospace" fontWeight="900">{label.slice(0, 22)}</text>
      <g className="ticket-eyes" fill="#191923">
        {sleepy ? <><path d="M121 128h43q-20 38-43 0M199 128h43q-20 38-43 0" /></> : <><ellipse cx="142" cy="137" rx="12" ry="18" /><ellipse cx="218" cy="137" rx="12" ry="18" /></>}
      </g>
      {sleepy ? <path d="M167 186q18-10 35 0" stroke="#191923" strokeWidth="5" /> : <g fill="#191923"><path d="M148 173Q180 226 213 173Z" /><path d="M168 193q12-10 25 0" stroke="#ff705c" strokeWidth="9" /></g>}
      {sleepy && <g className="ticket-candle"><path d="M180 55V20" stroke="#ff795e" strokeWidth="12" /><path className="candle-flame" d="M180 21Q162 10 180-5Q197 10 180 21" fill="#faff55" /></g>}
      {!sleepy && <g fill="currentColor" className="ticket-spark"><path d="m24 35 7 17 18 5-18 6-7 18-6-18-18-6 18-5ZM323 207l6 14 15 4-15 5-6 14-5-14-14-5 14-4Z" /></g>}
    </svg></div>
  );
}

export function TicketScene({ chapter, label, archetype }: { chapter: number; label?: string; archetype?: PersonaResult['archetype'] }) {
  if (chapter === 8 && archetype) return <div className="ticket-scene finale-portrait"><img src={ARCHETYPE_PORTRAITS[archetype]} alt={`${archetype} ticket character`} width={1280} height={1280} /></div>;
  return <div className={`ticket-scene scene-${chapter}`} aria-hidden="true">
    {chapter === 1 && <><span className="scene-orbit orbit-one" /><span className="scene-orbit orbit-two" /></>}
    {chapter === 1 && <div className="ticket-friend"><TicketMascot variant={1} label="SHIPPED IT" /></div>}
    {(chapter === 7 || chapter === 8) && archetype ? <ArchetypeMascot archetype={archetype} /> : chapter === 1 || chapter === 2 ? <TicketMascot sleepy={chapter === 2} label={label || CHAPTER_LABELS[chapter]} /> : <ChapterMascot chapter={chapter} />}
    <span className="story-sticker">{['WHAT A YEAR', 'SHIP HAPPENS', 'THE SURVIVOR', 'LET’S TALK', 'ON REPEAT', 'EVERYWHERE', 'NEW RECORD', 'THAT’S SO YOU', 'THAT’S A WRAP'][chapter]}</span>
  </div>;
}


/** The survivor gets its own seated silhouette, rather than a sleepy happy puppet. */
function SurvivorMascot({ label }: { label: string }) {
  return <div className="ticket-entrance entrance-sleepy">
    <svg className="survivor-art" viewBox="0 0 360 350" fill="none" aria-hidden="true">
      <ellipse cx="180" cy="332" rx="155" ry="13" fill="#191923" opacity=".2" />
      <g stroke="#272130" strokeWidth="2.5" strokeLinejoin="round">
        <path d="M40 260 307 257 329 280 298 291 337 305 301 319 321 328 28 328 44 312 22 300 41 285 24 275Z" fill="#b7a2ef" />
        <path d="m26 275 270 6 59-1M42 287l256 5M25 301l253 6 57-2M43 313l258 7" />
        <path d="m48 240 240-8 43 25-36 13-272-8Z" fill="#fff3df" />
        <path d="m56 236 42-10 14 24-41 7ZM260 269l25 3 7 30-21-7Z" fill="#ff9279" />
        <path d="m36 278 85 3-2 36-84-3Z" fill="#fff3df" />
      </g>
      <text x="77" y="293" textAnchor="middle" fill="#272130" fontSize="11" fontFamily="monospace" fontWeight="900">SPRINT</text>
      <text x="77" y="307" textAnchor="middle" fill="#272130" fontSize="11" fontFamily="monospace" fontWeight="900">PLANNING</text>
      <g stroke="#c6b1ff" strokeWidth="2" opacity=".9">
        <path d="M255 76 331 28 316 154ZM331 28l-34 102M331 28l-61 74M331 28l-9 99M275 64q22 32 50 17M263 84q32 42 58 26M281 49q24 19 47 14" />
        
      </g>
      <g className="survivor-spider"><path d="M316 154v27" stroke="#c6b1ff" strokeWidth="2" />
        <g stroke="#21172c" strokeWidth="3"><path d="m304 182-9-7m9 13-11 2m34-8 9-7m-9 13 11 2" /></g>
        <ellipse cx="316" cy="184" rx="13" ry="10" fill="#21172c" />
        <ellipse cx="312" cy="182" rx="3" ry="4" fill="#fff9e8" /><ellipse cx="321" cy="182" rx="3" ry="4" fill="#fff9e8" />
      </g>
      <g className="survivor-body">
        <path d="M86 69H244L281 101V132C257 132 257 160 281 160V232H75V160C99 160 99 132 75 132V85Z" fill="#fff3df" stroke="#272130" strokeWidth="4" strokeLinejoin="round" />
        <path d="m244 69 4 35 33-3Z" fill="#d9cce6" stroke="#272130" strokeWidth="3" strokeLinejoin="round" />
        <text x="169" y="105" textAnchor="middle" fill="#272130" fontSize="15" fontFamily="monospace" fontWeight="900">{label.slice(0, 18)}</text>
        <rect x="111" y="116" width="124" height="21" rx="8" fill="#c6a9ec" />
        <text x="173" y="131" textAnchor="middle" fill="#272130" fontSize="12" fontFamily="monospace" fontWeight="900">IN PROGRESS</text>
        <path d="M115 175q24 19 47-2M190 174q26 21 48-2" stroke="#c4a3e7" strokeWidth="7" strokeLinecap="round" />
        <g className="survivor-eyes" stroke="#272130" strokeWidth="3.5" fill="#fff9e8">
          <path d="m108 155 58-7q7 47-40 32-15-8-18-25ZM187 149h57q-4 44-39 30-16-8-18-30Z" />
          <path d="m145 151 14-2q3 19-14 17ZM193 151h14q2 19-11 17Z" fill="#272130" />
        </g>
        <path d="M164 203q11-10 23-1" stroke="#272130" strokeWidth="3" strokeLinecap="round" />
        <g className="survivor-hand-rest"><path d="M106 225q-13-19-5-36" stroke="#272130" strokeWidth="12" strokeLinecap="round" />
        <path d="M101 195q-23-4-20-19 1-11 8-6-4-18 5-16 7 1 9 17 15 1 12 16Z" fill="#fff3df" stroke="#272130" strokeWidth="3" />
        </g><g className="survivor-hand-tap"><path d="M247 223q22 0 30 22" stroke="#272130" strokeWidth="12" strokeLinecap="round" /><path d="M266 243q8-16 18-5l12 14q1 8-6 3-1 9-8 2-4 9-10 0-11 3-6-14Z" fill="#fff3df" stroke="#272130" strokeWidth="3" />
        </g><path d="M148 230q-17 17-18 54M202 231q24-20 22 21l-10 34" stroke="#272130" strokeWidth="20" strokeLinecap="round" />
        <g stroke="#272130" strokeWidth="3">
          <path d="M113 278q28-9 35 12l-6 33q-23 20-47 0-5-13 18-45Z" fill="#ff9279" />
          <path d="M199 278q19-10 30 8l25 35q-17 23-47 4-16-15-8-47Z" fill="#ff9279" />
          <path d="M96 310q19-9 46 3v10q-28 18-47 0ZM204 312q29-13 43 1l7 8q-21 21-47 4Z" fill="#fff3df" />
          <path d="m113 287 26 6m-30 3 27 6m68-15 22-5m-20 14 26-5" stroke="#fff3df" strokeWidth="4" />
        </g>
        <g className="ticket-candle">
          <path d="m163 66 5-34h12l-5 34" fill="#ff9279" stroke="#272130" strokeWidth="2" />
          <path d="m168 39 9 6m-11 4 9 6" stroke="#fff3df" strokeWidth="4" />
          <path d="M151 67q10-6 16 0 9-7 20 0 8 10-7 8-7-2-6 10-7 6-10-8-20 3-13-10Z" fill="#fff0a4" stroke="#272130" strokeWidth="2" />
          <path className="survivor-flame" d="M173 32q-16-8 3-27-2 13 5 17 3 8-8 10" fill="#ffda50" />
        </g>
      </g>
    </svg>
  </div>;
}

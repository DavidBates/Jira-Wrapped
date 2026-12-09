import type { PersonaResult } from '../types/jira';
import type { ReactNode } from 'react';

const INK = '#272130';
const PAPER = '#fff3df';

function Ticket({ label, mood = 'happy', color = PAPER }: { label: string; mood?: 'happy' | 'cool' | 'wow'; color?: string }) {
  return <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
    <path d="M97 83h152v38c-21 0-21 25 0 25v73H97v-73c21 0 21-25 0-25Z" fill={color} />
    <path d="M111 113h124" strokeDasharray="4 5" opacity=".3" />
    <text x="173" y="103" textAnchor="middle" fill={INK} stroke="none" fontFamily="monospace" fontWeight="900" fontSize="11">{label}</text>
    {mood === 'cool' ? <g fill={INK}><path d="M116 133h48v15q-24 25-43-1ZM182 133h48l-5 17q-24 24-43-2Z" /><path d="M164 138h18" /></g> : <g className="chapter-eyes" fill={INK} stroke="none"><ellipse cx="141" cy="145" rx="9" ry="13" /><ellipse cx="204" cy="145" rx="9" ry="13" /></g>}
    {mood === 'wow' ? <ellipse cx="173" cy="183" rx="12" ry="15" fill={INK} /> : <path d="M151 177q22 34 45 0Z" fill={INK} />}
    {mood !== 'wow' && <path d="M164 190q10-8 20 0" stroke="#ff9279" strokeWidth="6" />}
  </g>;
}

function Shoe({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
  return <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`} stroke={INK} strokeWidth="3"><path d="M-16-15q18-7 25 5l21 15q6 13-18 13h-36q-4-15 8-33Z" fill="#ff9279" /><path d="M-25 8h54v9h-54Z" fill={PAPER} /><path d="m-5-7 12 7m-20 0 12 7" stroke={PAPER} /></g>;
}

function Glove({ x, y }: { x: number; y: number }) {
  return <path transform={`translate(${x} ${y})`} d="M-12 7q-8-13 0-17 5-2 7 5-2-16 6-13 5 2 4 14 13-6 15 4 2 15-14 17Z" fill={PAPER} stroke={INK} strokeWidth="3" />;
}

function Scene({ name, children }: { name: string; children: ReactNode }) {
  return <div className="ticket-entrance"><svg className={`chapter-art art-${name}`} viewBox="0 0 360 350" fill="none" aria-hidden="true">
    <ellipse cx="180" cy="329" rx="150" ry="12" fill={INK} opacity=".16" />{children}
  </svg></div>;
}

function Welcome() {
  return <Scene name="welcome">
    <g className="welcome-rays" stroke="currentColor" strokeWidth="5" strokeLinecap="round"><path d="m60 72-19-16m134-17V18m122 54 19-16M45 162H23m289 0h22" /></g>
    <g transform="rotate(-9 180 230)" stroke={INK} strokeWidth="3"><path d="M49 174h253v138H49Z" fill="#b7a2ef" /><path d="M62 174v138M81 189h206v105H81Z" fill={PAPER} /><text x="185" y="283" fill={INK} stroke="none" fontSize="12" fontWeight="900" fontFamily="monospace" textAnchor="middle">THE YEARBOOK</text></g>
    <g className="welcome-pop"><path d="M122 210q-29 24-42 19M227 210q35 22 56-4" stroke={INK} strokeWidth="10" strokeLinecap="round" /><Ticket label="OPEN FOR THE LORE" mood="wow" /><Glove x={78} y={227} /><Glove x={283} y={202} />
      <path d="m133 78 24-49 38 46" fill="#ff9279" stroke={INK} strokeWidth="3" /><path d="m149 48 31 12m-39 6 46 9" stroke="#fff0a4" strokeWidth="5" /><circle cx="157" cy="29" r="7" fill="#fff0a4" stroke={INK} strokeWidth="3" />
    </g>
    <g className="chapter-confetti" stroke="#ff9279" strokeWidth="6"><path d="m43 108 12 7m248-1 11-12M74 43l8 11m189-18-5 14" /></g>
  </Scene>;
}

function Conversation() {
  return <Scene name="conversation">
    <g className="conversation-speaker">
      <g stroke={INK} strokeWidth="3"><path d="M20 22h157v47h-45l-12 28-13-28H20Z" fill="#b7a2ef" /><text x="98" y="51" textAnchor="middle" fontSize="14" fill={INK} stroke="none" fontWeight="900">hear me out</text></g>
      <g transform="translate(-31 22) scale(.86)"><Ticket label="LET’S TALK" /><path d="M109 212 95 263m132-52 14 52" stroke={INK} strokeWidth="12" /><Shoe x={89} y={270} /><Shoe x={244} y={270} flip /></g>
      <path d="M69 133q3-47 51-47t51 47" stroke={INK} strokeWidth="9" /><rect x="65" y="126" width="15" height="30" rx="6" fill="#ff9279" stroke={INK} strokeWidth="3" /><rect x="161" y="126" width="15" height="30" rx="6" fill="#ff9279" stroke={INK} strokeWidth="3" />
      <path d="M177 204q24-19 43-8" stroke={INK} strokeWidth="10" /><Glove x={219} y={194} />
    </g>
    <g className="conversation-listener">
      <g stroke={INK} strokeWidth="3"><path d="M219 104h120v49h-39l-10 35-14-35h-57Z" fill="#fff0a4" /><text x="279" y="133" textAnchor="middle" fontSize="13" fill={INK} stroke="none" fontWeight="900">one more thing</text></g>
      <g transform="translate(201 143) rotate(8) scale(.47)"><Ticket label="RE: RE: RE:" color="#b7a2ef" mood="wow" /></g>
    </g>
    <path d="M33 282h295v16H33Zm16 16v28m262-28v28" fill="#ff9279" stroke={INK} strokeWidth="4" />
    <g stroke={INK} strokeWidth="3"><path d="M204 271v-41m-18 41h36" /><rect x="192" y="194" width="24" height="42" rx="12" fill="#fff0a4" /><path d="M198 204h12m-12 7h12m-12 7h12" /></g>
  </Scene>;
}

function Rhythm() {
  return <Scene name="rhythm">
    <g className="music-note note-one" stroke="currentColor" strokeWidth="4"><path d="M45 99V58l23-8v37" /><ellipse cx="37" cy="100" rx="8" ry="5" fill="currentColor" /><ellipse cx="60" cy="88" rx="8" ry="5" fill="currentColor" /></g>
    <g className="music-note note-two" stroke="currentColor" strokeWidth="4"><path d="M300 94V53l19 7" /><ellipse cx="292" cy="95" rx="8" ry="5" fill="currentColor" /></g>
    <g className="dj-bob"><Ticket label="SPRINT FM" mood="cool" /><path d="M111 83q61-70 123 0" stroke={INK} strokeWidth="10" /><path d="M102 118V88m141 30V88" stroke="#ff9279" strokeWidth="15" strokeLinecap="round" /></g>
    <g stroke={INK} strokeWidth="3"><path d="M37 231h285v81H37Z" fill="#b7a2ef" /><path d="M37 231 68 204h226l28 27Z" fill={PAPER} /><path d="M50 312v16m259-16v16" strokeWidth="8" /></g>
    {[105, 254].map((x) => <g key={x} transform={`translate(${x} 252)`}><g className="vinyl-spin"><circle r="36" fill={INK} /><circle r="27" stroke="#6a5e78" strokeWidth="2" /><circle r="12" fill="#ff9279" /><path d="M0-30v10M0 20v10" stroke={PAPER} strokeWidth="3" /></g></g>)}
    <g className="dj-scratch"><path d="M103 174q-36 38 2 67" stroke={INK} strokeWidth="10" /><Glove x={105} y={240} /></g>
    <path d="M241 180q39 16 3 50" stroke={INK} strokeWidth="10" /><Glove x={246} y={229} />
    <g stroke={INK} strokeWidth="3"><path d="M165 243v45m15-45v45m15-45v45" /><path d="M159 258h12m3 20h12m3-28h12" stroke="#ff9279" strokeWidth="7" /></g>
  </Scene>;
}

function Traveler() {
  return <Scene name="traveler">
    <path className="map-route" d="M33 109Q56 30 121 52T288 53Q337 107 301 165" stroke="currentColor" strokeWidth="3" strokeDasharray="6 9" />
    <g fill="#ff9279" stroke={INK} strokeWidth="3"><path d="M37 91q-27-34 0-41 28 7 0 41Z" /><circle cx="37" cy="64" r="4" fill={PAPER} /><path d="M299 63q-27-34 0-41 28 7 0 41Z" /><circle cx="299" cy="36" r="4" fill={PAPER} /></g>
    <g className="traveler-step"><path d="M139 217 127 284m79-67 25 67" stroke={INK} strokeWidth="12" /><Shoe x={122} y={295} /><Shoe x={238} y={295} flip /><Ticket label="BOARDING PASS" /><path d="m119 81 20-29h68l22 29Z" fill="#b7a2ef" stroke={INK} strokeWidth="3" /><path d="M109 82h133" stroke={INK} strokeWidth="8" strokeLinecap="round" /></g>
    <g className="travel-map" stroke={INK} strokeWidth="3"><path d="m40 168 43-12 38 16 38-11v83l-38 12-38-16-43 12Z" fill="#fff0a4" /><path d="M83 156v84m38-68v84" opacity=".4" /><path d="m53 187 25 24 23-8 36 26" stroke="#ff9279" strokeDasharray="4 4" /></g>
    <g className="travel-case" stroke={INK} strokeWidth="3"><path d="M259 231v-31h28v31" /><rect x="238" y="226" width="72" height="84" rx="9" fill="#ff9279" /><path d="M250 233v68m48-68v68" /><path d="m254 248 27-5 5 22-27 5Z" fill="#b7a2ef" /><circle cx="253" cy="317" r="7" fill={INK} /><circle cx="295" cy="317" r="7" fill={INK} /></g>
    <path d="M244 177q29 5 29 22" stroke={INK} strokeWidth="10" /><Glove x={273} y={202} />
  </Scene>;
}

function Champion() {
  return <Scene name="champion">
    <g stroke={INK} strokeWidth="3"><path d="M25 279h86v49H25Zm86-29h138v78H111Zm138 42h86v36h-86Z" fill="#b7a2ef" /><path d="M111 250h138v78H111Z" fill="#ff9279" /><text x="180" y="307" textAnchor="middle" fill={INK} stroke="none" fontSize="40" fontWeight="900">1</text></g>
    <g className="champion-cheer"><path d="M141 205v26m65-26v26" stroke={INK} strokeWidth="12" /><Shoe x={133} y={232} /><Shoe x={214} y={232} flip /><Ticket label="NEW PERSONAL BEST" /><path d="M97 165Q49 148 49 104M249 165q41-20 37-61" stroke={INK} strokeWidth="11" /><Glove x={49} y={102} /><Glove x={286} y={102} />
      <g stroke={INK} strokeWidth="3"><path d="M29 48h40v30q-20 35-40 0Z" fill="#fff0a4" /><path d="M29 52H17q-3 30 17 23m35-23h13q3 30-17 23M49 90v12m-14 2h28" /><path d="m150 193 23 13 23-13" stroke="#ff9279" strokeWidth="8" /><circle cx="173" cy="209" r="10" fill="#fff0a4" /><path d="m173 202 2 4 5 1-4 3 1 5-4-2-4 2 1-5-4-3 5-1Z" fill="#ff9279" stroke="none" /></g>
    </g>
    <g className="chapter-confetti" stroke="currentColor" strokeWidth="5"><path d="m98 37 8 11m155-17-5 14M316 176l12 7M45 208l-11 9M178 27v14" /></g>
  </Scene>;
}

function Persona() {
  return <Scene name="persona">
    <g className="persona-halo" stroke="currentColor" strokeWidth="3"><path d="m180 15 29 45 53-20 1 58 59 8-32 45 42 37-53 22 6 59-55-12-25 55-37-43-48 32-13-56-58 2 19-54-47-33 46-33-20-54 59 1 12-56 49 30Z" opacity=".45" /></g>
    <g className="persona-cape"><path d="M111 133Q61 190 38 282l64-18 38 30 42-62 45 62 37-30 59 18q-18-96-83-149Z" fill="#ff9279" stroke={INK} strokeWidth="3" /><path d="m115 167-25 90m145-90 28 90" stroke={INK} strokeWidth="3" opacity=".3" /></g>
    <path d="M141 214v75m64-75v75" stroke={INK} strokeWidth="13" /><Shoe x={135} y={301} /><Shoe x={214} y={301} flip />
    <Ticket label="CHARACTER UNLOCKED" mood="cool" />
    <g className="persona-crown" stroke={INK} strokeWidth="3"><path d="m124 70-6-33 34 16 21-32 22 32 34-16-7 33Z" fill="#fff0a4" /><circle cx="173" cy="55" r="5" fill="#ff9279" /></g>
    <path d="M98 169q-30 14-17 48m168-48q31 14 17 48" stroke={INK} strokeWidth="10" /><Glove x={84} y={215} /><Glove x={263} y={215} />
  </Scene>;
}

function Finale() {
  return <Scene name="finale">
    <g className="finale-photo" transform="rotate(-12 90 100)" stroke={INK} strokeWidth="3"><path d="M26 37h96v110H26Z" fill={PAPER} /><path d="M36 47h76v66H36Z" fill="#b7a2ef" /><path d="m44 92 19-21 15 13 15-25 12 34" /><path d="M43 129h50" /></g>
    <g className="finale-receipt" stroke={INK} strokeWidth="3"><path d="M235 32h90v164l-9-6-9 6-9-6-9 6-9-6-9 6-9-6-9 6-9-6-9 6Z" fill="#fff0a4" /><path d="M248 55h64m-64 13h51m-51 15h64m-64 15h42m-42 15h64m-64 15h51" opacity=".45" /><text x="280" y="155" textAnchor="middle" fill={INK} stroke="none" fontSize="12" fontWeight="900">YOU DID THAT</text></g>
    <g transform="translate(0 26)"><Ticket label="SAVED TO THE LORE" /><path d="M141 218v48m66-48v48" stroke={INK} strokeWidth="12" /><Shoe x={134} y={274} /><Shoe x={213} y={274} flip /></g>
    <path d="M101 195q-21 12-6 43m155-43q25 12 7 43" stroke={INK} strokeWidth="12" />
    <g className="finale-camera" stroke={INK} strokeWidth="3"><path d="M110 206h137v65H110Z" fill="#b7a2ef" /><path d="M135 206v-10h34v10" fill={PAPER} /><circle cx="180" cy="239" r="24" fill={INK} /><circle cx="180" cy="239" r="14" fill="#7d75b4" /><circle cx="175" cy="234" r="5" fill={PAPER} /><rect x="218" y="214" width="19" height="10" fill="#fff0a4" /></g>
    <Glove x={108} y={237} /><Glove x={249} y={237} />
    <path className="camera-flash" d="m228 181 7-23 7 23 23 7-23 7-7 23-7-23-23-7Z" fill="#fff0a4" />
  </Scene>;
}

export function ChapterMascot({ chapter }: { chapter: number }) {
  switch (chapter) {
    case 0: return <Welcome />;
    case 3: return <Conversation />;
    case 4: return <Rhythm />;
    case 5: return <Traveler />;
    case 6: return <Champion />;
    case 7: return <Persona />;
    case 8: return <Finale />;
    default: return null;
  }
}


/** One character per computed archetype, shared by the reveal, finale and PNG. */
export function ArchetypeMascot({ archetype }: { archetype: PersonaResult['archetype'] }) {
  if (archetype === 'Explorer') return <Traveler />;
  if (archetype === 'Connector') return <Conversation />;
  if (archetype === 'Closer') return <Champion />;
  return <Scene name={archetype.toLowerCase()}>
    <g className="archetype-worker">
      <path d="M141 218v70m64-70v70" stroke={INK} strokeWidth="12" />
      <Shoe x={134} y={300} /><Shoe x={213} y={300} flip />
      <Ticket label={archetype === 'Builder' ? 'BUILT WITH CARE' : 'CHAOS, ORGANIZED'} />
      {archetype === 'Builder' ? <>
        <path d="M115 81q0-58 58-58t58 58Z" fill="#fff0a4" stroke={INK} strokeWidth="3" /><path d="M173 23v48M108 81h130" stroke={INK} strokeWidth="6" />
        <path d="M98 166q-32 14-23 46m174-46q27 16 24 45" stroke={INK} strokeWidth="10" />
        <Glove x={77} y={212} /><Glove x={274} y={209} />
        <g className="builder-tool" stroke={INK} strokeWidth="3"><path d="m62 209-15-57-13-7-4-23 13 11 10-4 4-16 12 20-6 14 16 58Z" fill="#b7a2ef" /></g>
        <path d="M222 223h94v66h-94Z" fill="#b7a2ef" stroke={INK} strokeWidth="3" /><path d="M234 239h68m-68 12h39m-39 12h52" stroke={INK} strokeWidth="3" />
      </> : <>
        <path d="M98 171q-24 14-19 42m170-42q26 14 23 42" stroke={INK} strokeWidth="10" />
        <path d="m42 183 87-8 9 112-87 8Z" fill="#b7a2ef" stroke={INK} strokeWidth="3" />
        <path d="m65 181-1-12 35-3 2 13" fill={PAPER} stroke={INK} strokeWidth="3" />
        <g className="triage-checks" stroke={INK} strokeWidth="3"><path d="m61 209 5 5 8-12m-12 34 5 5 8-12m-12 34 5 5 8-12M82 208l33-3m-31 27 33-3m-31 27 33-3" /></g>
        <Glove x={80} y={214} /><Glove x={273} y={212} />
        <g stroke={INK} strokeWidth="3"><path d="m263 174 10-41 8 2-10 41-7 8Z" fill="#ff9279" /><path d="M272 134q8-7 10 2" /></g>
        <path d="M129 135h32v25h-32Zm54 0h32v25h-32Zm-22 7h22" fill="#b7a2ef" fillOpacity=".55" stroke={INK} strokeWidth="3" />
      </>}
    </g>
  </Scene>;
}

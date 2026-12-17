export function Landscape(){
 return <svg className="scene" viewBox="0 0 760 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <defs>
 <linearGradient id="sky" x2="0.22" y2="1"><stop stopColor="var(--zenith)"/><stop offset=".76" stopColor="var(--horizon)"/></linearGradient>
 <linearGradient id="fade"><stop stopColor="var(--shade)" stopOpacity=".93"/><stop stopColor="var(--shade)" offset=".35" stopOpacity=".62"/><stop stopColor="var(--shade)" offset=".6" stopOpacity="0"/><stop stopColor="var(--shade)" offset="1" stopOpacity=".45"/></linearGradient>
 <linearGradient id="lake" x2="0" y2="1"><stop stopColor="var(--mist)"/><stop offset="1" stopColor="var(--ridge)"/></linearGradient>
 <path id="pine" d="M0 0L-5 14l3-1-6 10 4-1-7 11 5-1-7 10h11v5h4v-5h11l-7-10 5 1-7-11 4 1-6-10 3 1Z"/>
 <mask id="phase"><rect width="760" height="220" fill="white"/><circle className="eclipse" cx="459" cy="48" r="32" fill="black"/></mask>
 </defs>
 <path fill="url(#sky)" d="M0 0h760v220H0z"/>
 <g className="stars" fill="#ffffea">{Array.from({length:62},(_,i)=><circle key={i} cx={(i*163)%760} cy={6+(i*i*73+i*19)%100} r={i%4===0?1.45:.85} opacity={.45+i%5*.11}/>)}<path d="M366 21l2 7 6 1-6 2-2 6-1-6-7-2 7-1zM548 40l1 5 5 1-5 1-1 5-1-5-5-1 5-1z"/></g>
 <g fill="var(--disc)"><circle cx="443" cy="64" r="62" opacity=".09"/><circle cx="443" cy="64" r="46" opacity=".17"/><circle cx="443" cy="64" r="33" mask="url(#phase)"/></g>
 <g className="birds" fill="none" stroke="var(--ridge)" strokeWidth="2.4" strokeLinecap="round"><path d="M344 69q7 0 10 6q4-6 11-6M368 55q5 0 8 4 2-4 8-4M332 45q4 0 6 3l6-3"/></g>
 <path fill="var(--far)" d="M0 122L161 81l77 43 78-18 25 8 61-28 58 34 31-20 27-4 46-30 52 33 73-43 71 41v91H0"/>
 <path fill="var(--mist)" opacity=".72" d="M365 103l37-17 26 15-24-8-7 5-3-3zM518 96l46-30 33 21-32-12-10 10-2-5z"/>
 <path fill="var(--ridge)" d="M0 77Q94 39 218 96T420 141L530 110Q595 131 662 96L760 65V167H0"/>
 <path fill="url(#lake)" d="M0 145H760V220H0z"/>
 <g fill="var(--disc)" opacity=".68">{[40,66,21,32,14,39,22,10].map((w,i)=><rect key={i} width={w} height="1.7" rx="1" x={444-w/2+Math.cos(i*13)*6} y={147+i*5}/>)}</g>
 <path fill="var(--near)" d="M0 86Q152 70 274 136L406 154L307 160L384 167L0 188ZM760 75L544 137 487 151 579 156 760 159Z"/>
 <g fill="var(--shade)"><path d="M0 117Q146 109 268 169L399 212 512 220H0ZM760 132L596 162 464 218 408 220H760Z"/>
 {Array.from({length:66},(_,i)=>{const j=i%33,x=i<33?j*10:760-j*7,y=i<33?124+Math.pow(j/32,2)*72:134+j*1.52,size=(.72+.65*Math.sin(i*17)**2)*(1-j/42);return <use key={i} href="#pine" transform={'translate('+x+' '+(y-42*size)+') scale('+size+')'}/>})}</g>
 <path fill="url(#fade)" d="M0 0h760v220H0z"/>
 </svg>
}

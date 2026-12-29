const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
function chip(){
 let seed=5579;const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const tracks=seq(4,k=>'<g transform="rotate('+90*k+')">'+seq(24,i=>{
 let x=i*11-127,y=-190-rand()*130,b=x+(i-12)*9,ink=['#5ed7e7','#f4bf71','#61b2d5'][i%3]
 return `<path d="M${x} -124V${y}l${b-x} -105v-160" stroke="${ink}" opacity=".44" fill="none"/><circle cx="${x}" cy="${y}" r="2.4" fill="${ink}"/><path d="M${x} -121v-39" stroke="url(#pin)" stroke-width="6"/>`
 })+'</g>')
 const grid=seq(64,i=>{
 let x=i%8*21-84,y=Math.floor(i/8)*21-84,c=['#1d6179','#418b9f','#dfa864','#174864','#58b7bf'][Math.floor(rand()*5)]
 return `<g transform="translate(${x} ${y})"><rect width="20" height="20" fill="${c}" fill-opacity=".57" stroke="#8bdde4" stroke-width=".38"/>${seq(7,j=>`<path d="M2 ${2+j*2.5}h${4+rand()*13}" stroke="${rand()>.6?'#ffdc95':'#b5fcff'}" opacity=".72" stroke-width=".85"/>`)}</g>`
 })
 return `<svg viewBox="0 0 680 500" aria-hidden="true"><defs>
 <linearGradient id="pin"><stop stop-color="#dc9856"/><stop offset=".5" stop-color="#ffecad"/><stop offset="1" stop-color="#99652c"/></linearGradient>
 <linearGradient id="case" x2=".8" y2="1"><stop stop-color="#427b90"/><stop offset=".5" stop-color="#12384d"/><stop offset="1" stop-color="#061828"/></linearGradient>
 <radialGradient id="shine"><stop stop-color="#53eeee" stop-opacity=".52"/><stop offset="1" stop-color="#0c4059" stop-opacity="0"/></radialGradient>
 </defs><ellipse cx="335" cy="250" rx="340" ry="232" fill="url(#shine)"/>
 ${seq(135,()=>`<circle cx="${rand()*680}" cy="${rand()*500}" r="${rand()*1.45}" fill="#b1faff" opacity="${rand()*.75}"/>`)}
 <g transform="translate(340 255) scale(1.32 .78) rotate(-36)">${tracks}
 ${seq(19,i=>`<rect x="-137" y="-137" width="274" height="274" rx="10" fill="url(#case)" stroke="${i==18?'#91eff8':i%8?'#173449':'#ac8f52'}" transform="translate(${i*.99} ${-1.47*i})"/>`)}
 <g transform="translate(18 -26)">
 ${seq(4,k=>`<g transform="rotate(${k*90})">${seq(20,i=>`<rect x="${i*12-118}" y="-132" width="7" height="19" fill="url(#pin)" rx="1"/><path d="M${i*12-114} -113L${i*10-95} -97" stroke="#c5ac75" fill="none"/>`)}</g>`)}
 <rect x="-101" y="-101" width="202" height="202" fill="#082838" stroke="url(#pin)" stroke-width="3"/>
 <rect x="-92" y="-92" width="184" height="184" fill="#0e354b" stroke="#6bdfea"/>${grid}
 <rect x="-37" y="-37" width="74" height="74" fill="url(#case)" stroke="#ffdc92" stroke-width="2"/>
 ${seq(5,i=>`<rect x="${i*4-30}" y="${i*4-30}" width="${60-i*8}" height="${60-i*8}" fill="none" stroke="#6de3ed" opacity=".65"/>`)}
 </g></g></svg>`
}
function art(i){
 const wires=seq(9,k=>`<path d="M${72+k*17} 55v42l18 18v27"/>`)
 const graphics=[
 '<path d="M93 25h114M100 25v34l-33 64q-6 16 9 16h147q15 0 9-16l-33-64V25M86 93h126M112 93l22-24 32 5 26 19-16 32h-49zM134 69l12 31 20-26m-54 19 34 7 30 25m16-32-46 7-19 25"/><circle cx="168" cy="46" r="6"/>',
 '<circle cx="150" cy="83" r="64"/><circle cx="150" cy="83" r="57"/><path d="M104 77Q150 3 196 77M150 101l33-52M132 118h36"/><circle cx="150" cy="101" r="5"/>'+seq(13,j=>`<path transform="rotate(${j*10-60} 150 101)" d="M150 42v8"/>`),
 '<path d="M78 90a72 72 0 1 1 144 0M87 90a63 63 0 1 1 126 0M75 89h21v50H75zM204 89h21v50h-21z"/>'+seq(13,k=>`<path d="M${108+k*7} 110v${Math.sin(k*2)*39}"/>`),
 '<path d="M150 79l-66 55h133zM150 79l-22 55m22-55 31 55"/>'+seq(17,k=>`<path transform="rotate(${k*15-120} 150 79)" d="M150 56v-${22+k%3*8}"/>`)+'<circle cx="150" cy="79" r="10"/>',
 '<rect x="100" y="14" rx="36" width="100" height="117"/><path d="M112 129h76v9h-76zM127 155V43h46v112M150 155V40M118 78h64"/>'+seq(7,k=>`<ellipse cx="150" cy="${49+k*9}" rx="31" ry="6"/>`),
 '<path d="M65 65h170v70H65zM65 65l35-28h170v70l-35 28m0-70 35-28M124 65V39l30-24h60l-30 24v26m-60-26h60"/>'+wires,
 '<path d="M82 47Q65 152 191 132ZM138 89l42-50M120 120l-14 28h71l-16-20"/>'+seq(4,k=>`<path d="M${173+k*16} 15q53 22 54 65" opacity="${1-k*.18}"/>`),
 '<path d="M76 73h157l-32 65H44zM108 73l-32 65m64-65-32 65m64-65-32 65m64-65-32 65M66 95h157M56 117h156"/><circle cx="193" cy="35" r="15"/>'+seq(12,k=>`<path d="M193 12v-8" transform="rotate(${k*30} 193 35)"/>`)]
 return `<svg viewBox="0 0 300 164" aria-hidden="true" stroke="currentColor" stroke-width="1.65" fill="none" stroke-linejoin="round" stroke-linecap="round">${graphics[i]}</svg>`
}

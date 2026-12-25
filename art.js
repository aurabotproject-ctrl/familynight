/* Built-in cartoon cast (original SVG). Any file you drop into /images with the same name replaces it. */
(function () {
  const INK = '#1b1030';
  const S = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
  const eye = (x, y, r = 13, dx = 3, dy = 2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${S}/><circle cx="${x + dx}" cy="${y + dy}" r="${r * .45}" fill="${INK}"/>`;
  const shut = (x, y) => `<path d="M${x - 13} ${y}q13 12 26 0" fill="none" ${S}/>`;
  const xx = (x, y) => `<path d="M${x - 9} ${y - 9}l18 18M${x + 9} ${y - 9}l-18 18" ${S}/>`;
  const head = (fill, cx = 150, cy = 165) => `<ellipse cx="${cx}" cy="${cy}" rx="72" ry="76" fill="${fill}" ${S}/>`;
  const body = fill => `<path d="M55 330C55 255 95 232 150 232s95 23 95 98z" fill="${fill}" ${S}/>`;

  const mafia = () => body('#2c2250') +
    `<path d="M128 236l22 30 22-30z" fill="#fff" ${S}/><path d="M144 252h12l8 62-14 14-14-14z" fill="#ff3d6e" ${S}/>` +
    head('#ffc49b') +
    `<path d="M82 118c6-78 130-78 136 0z" fill="#3b2d68" ${S}/><path d="M86 102h128v18H86z" fill="#ff3d6e" ${S}/><ellipse cx="150" cy="122" rx="108" ry="15" fill="#3b2d68" ${S}/>` +
    `<path d="M104 146l36 12M196 146l-36 12" ${S}/>` + eye(121, 170, 14) + eye(180, 170, 11) +
    `<path d="M150 176q18 20-4 24" fill="none" ${S}/><path d="M118 214q12-18 32-4 20-14 32 4-18 12-32 2-14 10-32-2z" fill="${INK}"/><path d="M132 228q22 10 40-6" fill="none" ${S}/>`;

  const medic = () => body('#f4fbff') +
    `<path d="M110 240q-10 60 30 62t34-28" fill="none" stroke="#19b5a5" stroke-width="9" stroke-linecap="round"/><circle cx="176" cy="270" r="13" fill="#cfd8e3" ${S}/>` +
    head('#b9774f') +
    `<path d="M74 142c-30-90 70-105 82-60 40-45 100 10 70 70-10-40-30-52-62-56-35 22-60 24-90 46z" fill="#ff7ac3" ${S}/>` +
    `<path d="M112 56h76l-8 44h-60z" fill="#fff" ${S}/><path d="M144 64h12v9h9v12h-9v9h-12v-9h-9V73h9z" fill="#ff3d6e"/>` +
    `<circle cx="121" cy="168" r="27" fill="#dff6ff" ${S}/><circle cx="181" cy="168" r="27" fill="#dff6ff" ${S}/><path d="M148 168h6" ${S}/>` +
    `<circle cx="124" cy="171" r="8" fill="${INK}"/><circle cx="178" cy="171" r="8" fill="${INK}"/><path d="M124 210q26 26 52 0z" fill="#fff" ${S}/>`;

  const detective = () => body('#c98a3d') +
    `<path d="M108 238l42 46 42-46-14 62-28-16-28 16z" fill="#e8ad5c" ${S}/>` +
    head('#f2b58c') +
    `<path d="M80 128c0-86 140-86 140 0z" fill="#8a5a2b" ${S}/><path d="M76 122q74 26 148 0l14 16q-88 36-176 0z" fill="#a66f36" ${S}/><path d="M150 64v66M102 82q20 14 18 48M198 82q-20 14-18 48" fill="none" ${S}/>` +
    eye(120, 172, 12) + `<circle cx="186" cy="174" r="38" fill="#bfefff" fill-opacity=".65" stroke="#ffcf3f" stroke-width="10"/><circle cx="188" cy="176" r="19" fill="#fff" ${S}/><circle cx="192" cy="179" r="9" fill="${INK}"/><path d="M212 204l36 52" stroke="${INK}" stroke-width="16" stroke-linecap="round"/>` +
    `<path d="M122 218q18-10 40 6" fill="none" ${S}/><path d="M112 204q14-10 28 0" fill="none" ${S}/>`;

  const civilian = () => body('#41c7ff') +
    `<path d="M112 244v86M188 244v86" stroke="#ffcf3f" stroke-width="16"/>` +
    head('#ffd3b0') +
    `<path d="M92 112q10-50 58-36 8-34 30-20-10 10-4 22 40 10 34 48-50-34-118-14z" fill="#ff8a3d" ${S}/>` +
    eye(122, 162, 19, 0, 3) + eye(178, 162, 19, 0, 3) +
    `<circle cx="100" cy="196" r="10" fill="#ff8fa3"/><circle cx="200" cy="196" r="10" fill="#ff8fa3"/><ellipse cx="150" cy="212" rx="14" ry="18" fill="#7a1f3d" ${S}/><path d="M232 132q16 20 0 30-16-10 0-30z" fill="#9fe6ff" ${S}/>`;

  const ghost = () => `<path d="M70 300V160c0-110 160-110 160 0v140l-27-22-27 22-26-22-26 22-27-22z" fill="#e9f7ff" ${S}/>` +
    xx(120, 160) + xx(180, 160) + `<ellipse cx="150" cy="212" rx="20" ry="14" fill="${INK}"/><path d="M168 214q10 36-12 32-12-4-4-24z" fill="#ff6b8b" ${S}/><ellipse cx="150" cy="44" rx="56" ry="13" fill="none" stroke="#ffcf3f" stroke-width="9"/>`;

  const sleeper = () => `<path d="M236 38a50 50 0 1 0 36 80 62 62 0 0 1-36-80z" fill="#ffe27a" ${S}/>` + body('#6a4fd0') + head('#ffd3b0') +
    `<path d="M80 130c10-80 110-90 160-20l22 40-40-24q-70-30-142 4z" fill="#41c7ff" ${S}/><circle cx="264" cy="156" r="17" fill="#fff" ${S}/>` +
    shut(122, 172) + shut(178, 172) + `<ellipse cx="150" cy="212" rx="10" ry="8" fill="${INK}"/><text x="22" y="100" font-size="46" font-weight="900" fill="#fff">z</text><text x="48" y="64" font-size="32" font-weight="900" fill="#fff">z</text>`;

  const sunrise = () => `<g stroke="#ffcf3f" stroke-width="14" stroke-linecap="round"><path d="M150 20v34M40 70l26 24M260 70l-26 24M14 180h36M286 180h-36"/></g><circle cx="150" cy="180" r="92" fill="#ffcf3f" ${S}/>` +
    eye(120, 160, 17) + eye(180, 160, 17) + `<path d="M105 200q45 60 90 0z" fill="#7a1f3d" ${S}/><path d="M10 330q70-90 140-40 70-60 140 40z" fill="#3ddc97" ${S}/>`;

  const vote = () => [[75, '#41c7ff'], [150, '#ff3d6e'], [225, '#3ddc97']].map(([x, c], i) =>
    `<g transform="translate(${x} ${i === 1 ? 150 : 190}) rotate(${(i - 1) * 14})"><path d="M-28 30V-20a9 9 0 0 1 18 0v-34a10 10 0 0 1 20 0v34a9 9 0 0 1 18 0v14a9 9 0 0 1 16 4v26q-8 40-36 40t-36-34z" fill="#ffc49b" ${S}/><path d="M-30 60h60v90h-60z" fill="${c}" ${S}/></g>`).join('');

  const hung = () => `<g transform="translate(-42 40) scale(.75)">${civilian()}</g><g transform="translate(118 40) scale(.75)">${detective()}</g><text x="150" y="90" text-anchor="middle" font-size="88" font-weight="900" fill="#ffcf3f" stroke="${INK}" stroke-width="5">?!</text>`;

  const saved = () => `<path d="M150 30l110 40v80c0 90-60 140-110 160C100 290 40 240 40 150V70z" fill="#19b5a5" ${S}/><path d="M122 92h56v50h50v56h-50v50h-56v-50H72v-56h50z" fill="#fff" ${S}/>` +
    eye(132, 162, 12) + eye(168, 162, 12) + `<path d="M128 192q22 22 44 0" fill="none" ${S}/>`;

  const crown = `<path d="M95 62l-8-52 36 26 27-34 27 34 36-26-8 52z" fill="#ffcf3f" ${S}/>`;
  const winMafia = () => mafia() + crown;
  const winTown = () => `<g transform="translate(-30 90) scale(.66)">${medic()}</g><g transform="translate(132 90) scale(.66)">${detective()}</g><g transform="translate(30 50) scale(.8)">${civilian()}</g>` + crown;

  const logo = () => `<circle cx="150" cy="165" r="138" fill="#ff3d6e" ${S}/><circle cx="150" cy="165" r="116" fill="#2c2250" ${S}/>` +
    `<path d="M95 150c6-80 104-80 110 0z" fill="#0f0920" stroke="#fff" stroke-width="4"/><path d="M98 128h104v18H98z" fill="#ff3d6e"/><ellipse cx="150" cy="150" rx="92" ry="13" fill="#0f0920" stroke="#fff" stroke-width="4"/>` +
    `<circle cx="126" cy="180" r="9" fill="#ffcf3f"/><circle cx="174" cy="180" r="9" fill="#ffcf3f"/><text x="150" y="246" text-anchor="middle" font-size="50" font-weight="900" fill="#fff" font-family="Impact,sans-serif" letter-spacing="5">MAFIA</text>`;

  const ART = {
    'logo': logo, 'landing': logo, 'role-mafia': mafia, 'role-medic': medic, 'role-investigator': detective,
    'role-civilian': civilian, 'night': sleeper, 'morning': sunrise, 'death': ghost, 'saved': saved,
    'vote': vote, 'hung': hung, 'win-mafia': winMafia, 'win-town': winTown
  };
  const found = {};   // name -> url, or null when there is no custom image
  const pending = {};
  function probe(name) {
    if (name in pending) return pending[name];
    return pending[name] = new Promise(resolve => {
      const exts = ['jpg', 'png', 'jpeg', 'webp'];
      (function next(i) {
        if (i >= exts.length) { found[name] = null; return resolve(null); }
        const url = `images/${name}.${exts[i]}`, img = new Image();
        img.onload = () => { found[name] = url; resolve(url); };
        img.onerror = () => next(i + 1);
        img.src = url;
      })(0);
    });
  }
  window.Art = {
    html(name, cls = '') {
      const inner = found[name] ? `<img src="${found[name]}" alt="">` : `<svg viewBox="0 0 300 330" aria-hidden="true">${ART[name]()}</svg>`;
      return `<div class="art ${cls}" data-art="${name}">${inner}</div>`;
    },
    preload() { return Promise.all(Object.keys(ART).map(probe)); }
  };
})();

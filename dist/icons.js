const paths = {
 logout:'M9 4H4v16h5 M13 8l4 4-4 4 M8 12h13',
 briefcase:'M3 7h18v13H3Z M8 7V4h8v3 M3 12c5 3 13 3 18 0 M10 12h4v4h-4Z',
 phone:'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z M10 5h4 M11 19h2',
 circle:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z M12 7v5l3 2',
 home:'M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3Z',
 tools:'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
 play:'M8 8h8c3 0 4 2 4.8 5.2l.7 3.4c.7 3-1.3 4.3-3.1 2.4L15 16H9l-3.4 3c-1.8 1.9-3.8.6-3.1-2.4l.7-3.4C4 10 5 8 8 8Z M7 11v5 M4.5 13.5h5 M16 12h.01 M19 14h.01',
 campus:'M3 9 12 4l9 5-9 5Z M6 11v6c4 3 8 3 12 0v-6 M21 9v8',
 user:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a8 8 0 0 1 16 0v2',
 search:'M20 20l-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
 arrow:'M5 12h14 M13 6l6 6-6 6',
 arrowUp:'M6 18 18 6 M6 6h12v12',
 chevron:'m9 5 7 7-7 7',
 down:'m6 9 6 6 6-6',
 back:'M19 12H5 M11 6l-6 6 6 6',
 calendar:'M5 5h14a2 2 0 0 1 2 2v13H3V7a2 2 0 0 1 2-2ZM7 3v4 M17 3v4 M3 10h18 M7 14h3 M7 17h6 M15 14h2',
 pdf:'M6 3h8l4 4v14H6Z M14 3v5h4 M9 12h6 M9 15h6 M9 18h4',
 merge:'M8 3H3v15h11v-5 M10 3h8l3 3v15H10Z M18 3v4h3 M13 12h5 M13 15h5',
 image:'M3 4h18v16H3Z M3 16l6-6 5 5 3-3 4 4 M17 8h.01',
 calculator:'M5 3h14v18H5Z M8 6h8v4H8Z M8 14h1 M15 14h1 M8 18h1 M15 18h1',
 timer:'M16 3H8 M12 3v3 M19 6l2 2 M20 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z M12 9v5l3 2',
 check:'m5 12 4 4 10-10',
 lock:'M6 10h12v11H6Z M8 10V7a4 4 0 0 1 8 0v3',
 star:'m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z',
 wifi:'M3 8c5-4 13-4 18 0 M6 12c3-3 9-3 12 0 M9 16c2-1.5 4-1.5 6 0 M12 20h.01',
 shield:'M12 3 3 7v6c0 5 9 9 9 9s9-4 9-9V7Z m-4 9 3 3 5-5',
 close:'m6 6 12 12 M6 18 18 6',
 plus:'M12 5v14 M5 12h14',
 download:'M12 3v12 m-5-5 5 5 5-5 M4 16v5h16v-5',
 upload:'M12 16V4 m-5 5 5-5 5 5 M4 16v5h16v-5',
 coffee:'M4 7h12v9c0 3-12 3-12 0Z M16 8h3a3 3 0 0 1 0 6h-3 M3 21h15 M7 2v2 M12 2v2',
 music:'M9 18V5l11-2v13 M9 18c0 3-6 4-6 1s6-4 6-1Z M20 16c0 3-6 4-6 1s6-4 6-1Z M9 9l11-2',
 heart:'M12 21 3.5 12.5C-2 6 7 1 12 7c5-6 14-1 8.5 5.5Z',
 message:'M21 11a9 9 0 0 1-9 9H3l2-5a9 9 0 1 1 16-4Z M8 10h8 M8 14h5',
 more:'M5 12h.01 M12 12h.01 M19 12h.01',
 flag:'M5 21V3 M5 4c5-3 8 3 14 0v9c-6 3-9-3-14 0',
 bell:'M5 17h14l-2-3V9a5 5 0 0 0-10 0v5Z M9 21h6',
 reset:'M4 9a8 8 0 1 1 0 8 M4 3v6h6',
 pause:'M8 5v14 M16 5v14',
 playTriangle:'m8 5 11 7-11 7Z',
 trash:'M4 6h16 M9 3h6 M6 6l1 15h10l1-15 M10 10v7 M14 10v7',
 bolt:'m13 2-9 12h7l-1 8 10-13h-7Z',
 book:'M12 5c-4-3-8-2-10-1v15c4-2 7-1 10 1 3-2 6-3 10-1V4c-2-1-6-2-10 1Z M12 5v15',
 pin:'M8 3h8l-1 6 4 4v2H5v-2l4-4Z M12 15v7',
 crop:'M7 3v14h14 M3 7h14v14',
 list:'M9 6h12 M9 12h12 M9 18h12 M3 6h.01 M3 12h.01 M3 18h.01',
 wallet:'M3 5h16v15H3Z M3 5l13-3v3 M15 10h7v6h-7Z M18 13h.01',
 globe:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z M3 12h18 M12 3c5 5 5 13 0 18-5-5-5-13 0-18Z',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z M12 11v6 M12 7h.01',
 grid:'M3 3h18v18H3Z M9 3v18 M15 3v18 M3 9h18 M3 15h18',
 trophy:'M8 3h8v7a4 4 0 0 1-8 0Z M8 5H3v3a5 5 0 0 0 5 5 M16 5h5v3a5 5 0 0 1-5 5 M12 14v6 M7 21h10',
 volume:'M4 9h4l5-4v14l-5-4H4Z M17 8a6 6 0 0 1 0 8',
 building:'M4 21V6l8-3 8 3v15 M8 8h1 M15 8h1 M8 12h1 M15 12h1 M10 21v-5h4v5',
 cloud:'M7 18a5 5 0 1 1-1-10 6 6 0 0 1 12-1 5 5 0 0 1 0 11Z',
 sort:'M7 3v18 m-4-4 4 4 4-4 M17 21V3 m-4 4 4-4 4 4',
 checkSquare:'M21 12v9H3V3h12 M8 11l4 4 9-11',
 ruler:'m3 16 13-13 5 5L8 21Z M13 6l2 2 M9 10l2 2 M5 14l2 2',
 percentage:'M5 19 19 5 M8 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z M20 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
 link:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2 M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2'
};
paths.sun="M12 3V1 M12 23v-2 M3 12H1 M23 12h-2 M4 4l2 2 M18 18l2 2 M20 4l-2 2 M6 18l-2 2 M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z";
paths.moon="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z";
paths.compass="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z M15 8l-2 5-5 2 2-5Z";
paths.bookmark="M6 3h12v18l-6-4-6 4Z";
paths.briefcase="M3 7h18v14H3Z M8 7V3h8v4 M3 12c5 4 13 4 18 0 M10 13h4v3h-4Z";
paths.clock="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z M12 6v6l4 2";
paths.monitor="M3 3h18v13H3Z M12 16v5 M7 21h10";
paths.settings="m9 3-1 3-3 1 1 3-2 2 2 2-1 3 3 1 1 3h6l1-3 3-1-1-3 2-2-2-2 1-3-3-1-1-3Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z";
paths.sparkles="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z M20 2v4 M18 4h4";
paths.menu='M4 7h16 M4 12h16 M4 17h16';
paths.mail='M3 5h18v14H3Z m0 0 9 8 9-8';
paths.instagram='M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z M17 7h.01';
paths.linkedin='M4 9v11 M4 4v.01 M9 20V9h4v2c2-4 7-3 7 2v7 M13 12v8';
paths.youtube='M20 5c2 0 2 14 0 14H4C2 19 2 5 4 5Z m-10 3 6 4-6 4Z';
paths.x='M4 3h4l12 18h-4Z M20 3 4 21';
paths.github='M8 20c-4 1-4-2-6-2 M8 22v-4c-5-1-6-8-2-10 0-2 0-3 1-4l4 2h2l4-2c1 1 1 2 1 4 4 2 3 9-2 10v4';
paths.discord='M8 5 5 6c-2 4-3 8-3 12l5 2 1-2 M16 5l3 1c2 4 3 8 3 12l-5 2-1-2 M7 8c3-2 7-2 10 0 M7 16c3 2 7 2 10 0 M8 12h.01 M16 12h.01';
paths.whatsapp='M20.6 11.7a8.6 8.6 0 0 1-12.8 7.5L3 20.5l1.3-4.7a8.6 8.6 0 1 1 16.3-4.1Z M8.2 7.2c.2-.3.5-.3.8-.3h.4c.2 0 .3.1.4.4l.8 1.8c.1.3.1.5-.1.7l-.6.8c-.2.2-.2.3 0 .6.6 1 1.5 1.8 2.5 2.3.3.2.5.1.7-.1l.8-1c.2-.2.4-.3.6-.2l1.8.9c.3.1.4.2.4.4-.1.7-.4 1.2-.9 1.5-.6.4-1.4.5-2.4.1-1.3-.5-2.8-1.3-4-2.5-1.1-1.2-1.9-2.5-2-3.5-.1-.8.2-1.4.8-1.9Z';
paths.telegram='m3 10 18-7-4 18-6-5-3 3 1-6 8-7-10 7Z';
paths.facebook='M14 21v-8h4l1-4h-5V6c0-2 2-2 5-2V1h-4c-4 0-6 2-6 6v2H6v4h3v8';
paths.file=paths.pdf;
export const icon = (name) => name==="whatsapp"?whatsAppMark:`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name] || paths.tools}"/></svg>`;
paths.edit='m4 16 12-12a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1Z M14 6l4 4';
paths.up='M12 20V4 M5 11l7-7 7 7';
const whatsAppMark='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" style="fill:currentColor;stroke:none"><path fill-rule="evenodd" d="M2.5 11.7a9.55 9.55 0 1 1 4.92 8.36L2 21.5l1.5-5.24A9.6 9.6 0 0 1 2.5 11.7Zm9.55-7.88a7.89 7.89 0 0 0-6.8 11.9l.2.32-.9 3.12 3.2-.85.3.18a7.9 7.9 0 1 0 4-14.67Zm-3.3 3.5c.17-.15.38-.2.6-.2h.57c.26 0 .35.07.48.38l.93 2.19c.08.24.08.39-.02.57-.16.31-.55.75-.77 1.01-.15.16-.18.3-.05.51.72 1.25 1.7 2.12 3.05 2.71.22.11.4.08.55-.13l.91-1.12c.16-.2.33-.21.58-.11l2.04.98c.23.12.27.22.26.47-.02.59-.23 1.29-.63 1.63-.5.44-1.29.82-2.03.76-1.75-.16-3.89-1.28-5.51-3.06-1.53-1.68-2.16-3.17-2-4.44.09-.88.55-1.63 1.04-2.15Z"/></svg>';

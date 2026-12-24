/* Duotone icons: a soft filled shape under a crisp outline, both in the icon's own colour. */
(() => {
  const I = {
    home: ['M4 10.5 12 4l8 6.5V20H4z', 'M4 10.5 12 4l8 6.5V20a0 0 0 0 1 0 0H4zM9.5 20v-5.5h5V20'],
    plan: ['M4 7h16v13H4z', 'M4 6.5h16V20H4zM4 10.5h16M8.5 3.5v5M15.5 3.5v5M8 14h3M8 17h6'],
    syllabus: ['M5 4.5h9.5a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z', 'M5 17V4.5h9.5a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3zm0 0a3 3 0 0 1 3-3h9.5M9 8.5h5'],
    mistakes: ['M4 4.5h5v15H4zM10.5 4.5h5v9h-5zM17 4.5h3v6h-3z', 'M4 4.5h5v15H4zM10.5 4.5h5v9h-5zM17 4.5h3v6h-3z'],
    papers: ['M6 3.5h8l4 4V20.5H6z', 'M6 3.5h8l4 4V20.5H6zM14 3.5v4h4M9 12h6M9 15.5h6M9 9h2'],
    chapters: ['M7 3.5h7l4.5 4.5v12a.5.5 0 0 1-.5.5H7a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 7 3.5z', 'M7 3.5h7l4.5 4.5v12a.5.5 0 0 1-.5.5H7a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 7 3.5zM13.5 3.8v4.7h4.7M9 13h6M9 16.5h4'],
    questions: ['M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z', 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM9.6 9.6a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2.9-1.2 1.8M12 16.6h.01'],
    cards: ['M7 6.5h12v12H7z', 'M7 6.5h12v12H7zM5 16.5V4.5h12'],
    focus: ['M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2M9.5 2.5h5'],
    speak: ['M9 4.5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z', 'M9 4.5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5.5 10.5a6.5 6.5 0 0 0 13 0M12 17v4M9 21h6'],
    write: ['M15.5 4.5l4 4L9 19H5v-4z', 'M15.5 4.5l4 4L9 19H5v-4zM13 7l4 4M4 21h16'],
    insights: ['M5 13h3.5v7H5zM10.25 8h3.5v12h-3.5zM15.5 4h3.5v16h-3.5z', 'M5 13h3.5v7H5zM10.25 8h3.5v12h-3.5zM15.5 4h3.5v16h-3.5zM3.5 20.5h17'],
    settings: ['M15 5.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM9 13.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z', 'M15 5.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM9 13.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM4 8h8.5M17.5 8H20M4 16h2.5M11.5 16H20'],
    search: ['M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z', 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20 20'],
    flame: ['M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.6-5.6 3.9-8.8 1.6 1.4 2 3 2 4.4 1.2-.6 2-2 2.1-3.6 2.2 1.9 3 4.8 3 8 0 3.6-2.6 6.2-4.5 6.2z', 'M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.6-5.6 3.9-8.8 1.6 1.4 2 3 2 4.4 1.2-.6 2-2 2.1-3.6 2.2 1.9 3 4.8 3 8 0 3.6-2.6 6.2-6.5 6.2z'],
    check: ['', 'M5 12.5l4.5 4.5L19 7.5'],
    bolt: ['M13 3 5 13.5h6L10 21l8-10.5h-6z', 'M13 3 5 13.5h6L10 21l8-10.5h-6z'],
    plus: ['', 'M12 5v14M5 12h14'],
    play: ['M8 5.5v13l10-6.5z', 'M8 5.5v13l10-6.5z'],
    pause: ['M7 5h3.5v14H7zM13.5 5H17v14h-3.5z', 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z'],
    chevron: ['', 'M9 6l6 6-6 6'],
    folder: ['M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z', 'M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z'],
    gains: ['M5 15.5h3V20H5zM10.5 11.5h3V20h-3zM16 7.5h3V20h-3z', 'M4 12.5l5.5-5 3 2.5L19 4M15 4h4v4M5 20v-3.5M10.5 20v-6M16 20V11'],
    target: ['M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01'],
    more: ['M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
    dock: ['', 'M5 15l7-7 7 7'],
    link: ['', 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'],
    trash: ['M6.5 7h11l-1 13h-9z', 'M4.5 7h15M6.5 7l1 13h9l1-13M10 7V4.5h4V7']
  };
  /* Each page has its own hue in the dock. */
  A.ICON_HUE = { home: '#ff2d55', plan: '#0a84ff', syllabus: '#30c26b', mistakes: '#ff9f0a', papers: '#5e8bff', questions: '#30b0c7', chapters: '#0a9a86', cards: '#bf5af2', focus: '#ff375f', speak: '#ff6b2c', insights: '#7c5cff', gains: '#30b0c7', settings: '#8e8e93' };
  A.icon = (name, color, size = 22) => {
    const [fill, line] = I[name] || I.home;
    return `<svg class="ico" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" style="${color ? '--ic:' + color : ''}">${fill ? `<path d="${fill}" fill="var(--ic,currentColor)" opacity=".28"/>` : ''}<path d="${line}" fill="none" stroke="var(--ic,currentColor)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  };
})();

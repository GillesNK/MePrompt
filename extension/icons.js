(() => {
  const NS = "http://www.w3.org/2000/svg";
  const shapes = {
    sparkles: [["path", { d: "m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" }], ["path", { d: "m19 14 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z" }], ["path", { d: "m5 2 .8 2.2L8 5l-2.2.8L5 8l-.8-2.2L2 5l2.2-.8L5 2Z" }]],
    x: [["path", { d: "m18 6-12 12M6 6l12 12" }]],
    wand: [["path", { d: "m15 4 5 5M13 6l6 6M4 20l11-11M3 7l1 1M7 3l1 1M18 16l1 1M20 12l1 1" }], ["path", { d: "m14 5 5 5" }]],
    folder: [["path", { d: "M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-10Z" }]],
    user: [["path", { d: "M20 21a8 8 0 0 0-16 0" }], ["circle", { cx: "12", cy: "8", r: "4" }]],
    list: [["path", { d: "M8 6h13M8 12h13M8 18h13" }], ["path", { d: "M3 6h.01M3 12h.01M3 18h.01" }]],
    basket: [["path", { d: "m5 11 1 10h12l1-10" }], ["path", { d: "m3 11 3-7M21 11l-3-7M2 11h20M9 11l1 10M15 11l-1 10" }]],
    image: [["rect", { x: "3", y: "3", width: "18", height: "18", rx: "2" }], ["circle", { cx: "9", cy: "9", r: "2" }], ["path", { d: "m21 15-4-4L5 21" }]],
    film: [["rect", { x: "3", y: "3", width: "18", height: "18", rx: "2" }], ["path", { d: "M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4" }]],
    code: [["path", { d: "m8 17-5-5 5-5M16 7l5 5-5 5M14 4l-4 16" }]],
    megaphone: [["path", { d: "m3 11 18-5v12L3 13v-2ZM11.6 15.4 14 21h-4l-2.2-6.6" }], ["path", { d: "M5 14v4a2 2 0 0 0 2 2h2" }]],
    brain: [["path", { d: "M12 18V5a3 3 0 0 0-5.8-1A4 4 0 0 0 4 11a4 4 0 0 0 2 7.5A3.5 3.5 0 0 0 12 18ZM12 18V5a3 3 0 0 1 5.8-1A4 4 0 0 1 20 11a4 4 0 0 1-2 7.5A3.5 3.5 0 0 1 12 18Z" }]],
    shield: [["path", { d: "M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" }], ["path", { d: "m9 12 2 2 4-4" }]],
    file: [["path", { d: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" }], ["path", { d: "M14 2v6h6M8 13h8M8 17h8" }]],
    copy: [["rect", { x: "8", y: "8", width: "13", height: "13", rx: "2" }], ["path", { d: "M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" }]],
    send: [["path", { d: "m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13" }]],
    download: [["path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" }]],
    upload: [["path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" }]],
    search: [["circle", { cx: "11", cy: "11", r: "8" }], ["path", { d: "m21 21-4.3-4.3" }]],
    plus: [["path", { d: "M12 5v14M5 12h14" }]],
    arrow: [["path", { d: "M7 17 17 7M7 7h10v10" }]],
    zap: [["path", { d: "m13 2-3 8H5l6 12 3-8h5L13 2Z" }]],
    lightbulb: [["path", { d: "M9 18h6M10 22h4M15.1 14a6 6 0 1 0-6.2 0c.6.4 1.1 1.1 1.1 2h4c0-.9.5-1.6 1.1-2Z" }]],
    pin: [["path", { d: "M12 17v5M5 17h14M8 3h8l-1 7 3 3v2H6v-2l3-3-1-7Z" }]],
    settings: [["path", { d: "M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3" }], ["path", { d: "M2 14h4M10 8h4M18 16h4" }]],
  };

  function create(name, size = 16, className = "") {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    if (className) svg.setAttribute("class", className);
    (shapes[name] || shapes.sparkles).forEach(([tag, attrs]) => {
      const element = document.createElementNS(NS, tag);
      Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, value));
      svg.append(element);
    });
    return svg;
  }

  function decorate(scope = document) {
    scope.querySelectorAll("[data-ap-icon]").forEach((slot) => {
      const name = slot.getAttribute("data-ap-icon");
      const size = Number(slot.getAttribute("data-ap-icon-size")) || 16;
      slot.replaceChildren(create(name, size));
      slot.classList.add("ap-icon");
    });
  }

  globalThis.MePromptIcons = { create, decorate };
})();

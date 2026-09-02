// Keyboard layout definitions, KLE parsing engine, and case finishes from kbsim-master

export interface KeyCapData {
  keyid: number;
  class: string; // e.g. "Q", "ENTER", "SPACE", "BACKSPACE"
  legend: string;
  sublegend: string;
  x: number;
  y: number;
  width: number;
  height: number;
  keytopcolor: string;
  keybordercolor: string;
  textcolor: string;
}

export interface ParsedKeyboardLayout {
  id: string;
  name: string;
  keys: KeyCapData[];
  keyLocations: Record<string, KeyCapData[]>; // class -> KeyCapData[]
  keyboardWidth: number;
  keyboardHeight: number;
}

export interface CaseColorOption {
  id: string;
  name: string;
  background: string;
}

// 1. Exact keyboard presets from kbsim-master
export const KEY_PRESETS = [
  {
    id: "oblivion_fullsize",
    name: "Oblivion Fullsize (100%)",
    category: "Fullsize",
    kle: `[{c:"#4d4d4d",t:"#d64827"},"Esc",{x:1,c:"#d7d6d2",t:"#000000"},"F1","F2","F3","F4",{x:0.5,c:"#4d4d4d",t:"#b7b2a6"},"F5","F6","F7","F8",{x:0.5,c:"#d7d6d2",t:"#000000"},"F9","F10","F11","F12",{x:0.25,c:"#4d4d4d",t:"#b7b2a6"},"PrtSc","Scroll Lock","Pause\\nBreak"],
          [{y:0.25,c:"#d7d6d2",t:"#4d4d4d"},"~\\n\`","!\\n1","@\\n2","#\\n3","$\\n4","%\\n5","^\\n6","&\\n7","*\\n8","(\\n9",")\\n0","_\\n-","+\\n=",{c:"#4d4d4d",t:"#9b91b5",w:2},"Backspace",{x:0.25,t:"#b7b2a6"},"Insert","Home","PgUp",{x:0.25,t:"#d64827"},"Num Lock",{t:"#b7b2a6"},"/","*","-"],
          [{t:"#9b91b5",w:1.5},"Tab",{c:"#d7d6d2",t:"#4d4d4d"},"Q","W","E","R","T","Y","U","I","O","P","{\\n[","}\\n]",{w:1.5},"|\\n\\\\",{x:0.25,c:"#4d4d4d",t:"#b7b2a6"},"Delete","End","PgDn",{x:0.25,c:"#d7d6d2",t:"#4d4d4d"},"7\\nHome","8\\n↑","9\\nPgUp",{c:"#4d4d4d",t:"#b7b2a6",h:2},"+"],
          [{t:"#8ead53",w:1.75},"Caps Lock",{c:"#d7d6d2",t:"#4d4d4d"},"A","S","D","F","G","H","J","K","L",":\\n;","\\"\\n'",{c:"#4d4d4d",t:"#8ead53",w:2.25},"Enter",{x:3.5,c:"#d7d6d2",t:"#4d4d4d"},"4\\n←","5","6\\n→"],
          [{c:"#4d4d4d",t:"#f4962d",w:2.25},"Shift",{c:"#d7d6d2",t:"#4d4d4d"},"Z","X","C","V","B","N","M","<\\n,",">\\n.","?\\n/",{c:"#4d4d4d",t:"#f4962d",w:2.75},"Shift",{x:1.25,t:"#b7b2a6"},"↑",{x:1.25,c:"#d7d6d2",t:"#4d4d4d"},"1\\nEnd","2\\n↓","3\\nPgDn",{c:"#4d4d4d",t:"#8ead53",h:2},"Enter"],
          [{t:"#2a82ad",w:1.25},"Ctrl",{t:"#d64827",w:1.25},"Win",{t:"#2a82ad",w:1.25},"Alt",{c:"#d7d6d2",t:"#4d4d4d",a:7,w:6.25},"",{c:"#4d4d4d",t:"#2a82ad",a:4,w:1.25},"Alt",{t:"#d64827",w:1.25},"Win",{t:"#2a82ad",w:1.25},"Menu",{w:1.25},"Ctrl",{x:0.25,t:"#b7b2a6"},"←","↓","→",{x:0.25,c:"#d7d6d2",t:"#4d4d4d",w:2},"0\\nIns",".\\nDel"]`
  },
  {
    id: "9009_wkltkl",
    name: "9009 Classic (TKL)",
    category: "TKL",
    kle: `[{c:"#bcb59f",t:"#383537"},"Esc",{x:1,c:"#ddd7cb"},"F1","F2","F3","F4",{x:0.5,c:"#bcb59f"},"F5","F6","F7","F8",{x:0.5,c:"#ddd7cb"},"F9","F10","F11","F12",{x:0.2,c:"#bcb59f"},"PrtSc","Scroll Lock","Pause\\nBreak"],
          [{y:0.19,c:"#ddd7cb"},"~\\n\`","!\\n1","@\\n2","#\\n3","$\\n4","%\\n5","^\\n6","&\\n7","*\\n8","(\\n9",")\\n0","_\\n-","+\\n=",{c:"#bcb59f",w:2},"Backspace",{x:0.2},"Insert","Home","PgUp"],
          [{w:1.5},"Tab",{c:"#ddd7cb"},"Q","W","E","R","T","Y","U","I","O","P","{\\n[","}\\n]",{w:1.5},"|\\n\\\\",{x:0.2,c:"#bcb59f"},"Delete","End","PgDn"],
          [{w:1.75},"Caps Lock",{c:"#ddd7cb"},"A","S","D","F","G","H","J","K","L",":\\n;","\\"\\n'",{c:"#bcb59f",w:2.25},"Enter"],
          [{w:2.25},"Shift",{c:"#ddd7cb"},"Z","X","C","V","B","N","M","<\\n,",">\\n.","?\\n/",{c:"#bcb59f",w:2.75},"Shift",{x:1.2},"↑"],
          [{w:1.5},"Ctrl",{x:1,w:1.5},"Alt",{c:"#ddd7cb",a:7,w:7},"",{c:"#bcb59f",a:4,w:1.5},"Alt",{x:1,w:1.5},"Ctrl",{x:0.2},"←","↓","→"]`
  },
  {
    id: "dracula_tkl",
    name: "Dracula (TKL)",
    category: "TKL",
    kle: `[{c:"#bd93f9",t:"#282a36"},"Esc",{x:1,c:"#44475a",t:"#f8f8f2"},"F1","F2","F3","F4",{x:0.5,c:"#282a36"},"F5","F6","F7","F8",{x:0.5,c:"#44475a"},"F9","F10","F11","F12",{x:0.25,c:"#282a36"},"PrtSc","Scroll Lock","Pause\\nBreak"],
          [{y:0.25},"~\\n\`",{c:"#44475a"},"!\\n1","@\\n2","#\\n3","$\\n4","%\\n5","^\\n6","&\\n7","*\\n8","(\\n9",")\\n0","_\\n-","+\\n=",{c:"#282a36",t:"#ff79c6",w:2},"Backspace",{x:0.25,t:"#f8f8f2"},"Insert","Home","PgUp"],
          [{t:"#ff79c6",w:1.5},"Tab",{c:"#44475a",t:"#f8f8f2"},"Q","W","E","R","T","Y","U","I","O","P","{\\n[","}\\n]",{c:"#282a36",w:1.5},"|\\n\\\\",{x:0.25},"Delete","End","PgDn"],
          [{t:"#bd93f9",w:1.75},"Caps Lock",{c:"#44475a",t:"#f8f8f2"},"A","S","D","F","G","H","J","K","L",":\\n;","\\"\\n'",{c:"#bd93f9",t:"#282a36",w:2.25},"Enter"],
          [{c:"#282a36",t:"#8be9fd",w:2.25},"Shift",{c:"#44475a",t:"#f8f8f2"},"Z","X","C","V","B","N","M","<\\n,",">\\n.","?\\n/",{c:"#282a36",t:"#8be9fd",w:2.75},"Shift",{x:1.25,c:"#f8f8f2",t:"#282a36"},"↑"],
          [{c:"#282a36",t:"#f1fa8c",w:1.5},"Ctrl",{t:"#ff79c6"},"Win",{t:"#bd93f9",w:1.5},"Alt",{c:"#bd93f9",t:"#f8f8f2",a:7,w:7},"",{c:"#282a36",t:"#bd93f9",a:4,w:1.5},"Alt",{t:"#ff79c6"},"Win",{t:"#f1fa8c",w:1.5},"Ctrl",{x:0.25,c:"#ff79c6",t:"#282a36"},"←",{c:"#bd93f9"},"↓",{c:"#8be9fd"},"→"]`
  },
  {
    id: "laser_75",
    name: "Cyber Laser (75%)",
    category: "75%",
    kle: `[{c:"#ce234e",t:"#26204b",a:6},"Esc",{c:"#2f1c75",t:"#00a2b0"},"F1","F2","F3","F4",{c:"#26204b",t:"#ce234e"},"F5","F6","F7","F8",{c:"#2f1c75",t:"#00a2b0"},"F9","F10","F11","F12",{c:"#26204b",t:"#ce234e",a:5},"PrtSc\\nNmLk","Pause\\nScrLk","Delete\\nInsert"],
          [{c:"#2f1c75",t:"#00a2b0",a:4},"~\\n\`","!\\n1","@\\n2","#\\n3","$\\n4","%\\n5","^\\n6","&\\n7","*\\n8","(\\n9",")\\n0","_\\n-","+\\n=",{c:"#26204b",t:"#ce234e",a:6,w:2},"Backspace","Home"],
          [{a:4,w:1.5},"Tab",{c:"#2f1c75",t:"#00a2b0"},"Q","W","E","R","T","Y","U","I","O","P","{\\n[","}\\n]",{w:1.5},"|\\n\\\\",{c:"#26204b",t:"#ce234e",a:6},"PgUp"],
          [{a:4,w:1.75},"Caps Lock",{c:"#2f1c75",t:"#00a2b0"},"A","S","D","F","G","H","J","K","L",":\\n;","\\"\\n'",{c:"#26204b",t:"#ce234e",a:6,w:2.25},"Enter","PgDn"],
          [{w:2.25},"Shift",{c:"#2f1c75",t:"#00a2b0",a:4},"Z","X","C","V","B","N","M","<\\n,",">\\n.","?\\n/",{c:"#26204b",t:"#ce234e",a:6,w:1.75},"Shift",{c:"#ce234e",t:"#26204b",a:7},"↑",{c:"#26204b",t:"#ce234e",a:6},"End"],
          [{w:1.25},"Ctrl",{w:1.25},"Win",{w:1.25},"Alt",{c:"#ce234e",t:"#26204b",a:7,w:6.25},"",{c:"#26204b",t:"#ce234e",a:6},"Alt","Fn","Ctrl",{c:"#ce234e",t:"#26204b",a:7},"←","↓","→"]`
  },
  {
    id: "cafe_65",
    name: "Cafe Espresso (65%)",
    category: "65%",
    kle: `[{c:"#dec19b",t:"#3f3a37",a:6},"Esc",{c:"#cfcfc5",a:4},"!\\n1","@\\n2","#\\n3","$\\n4","%\\n5","^\\n6","&\\n7","*\\n8","(\\n9",")\\n0","_\\n-","+\\n=",{c:"#3f3a37",t:"#cfcfc5",a:6,w:2},"Backspace",{a:4},"~\\n\`"],
          [{w:1.5},"Tab",{c:"#cfcfc5",t:"#3f3a37"},"Q","W","E","R","T","Y","U","I","O","P","{\\n[","}\\n]",{w:1.5},"|\\n\\\\",{c:"#3f3a37",t:"#cfcfc5",a:6},"Delete"],
          [{a:4,w:1.75},"Caps Lock",{c:"#cfcfc5",t:"#3f3a37"},"A","S","D","F","G","H","J","K","L",":\\n;","\\"\\n'",{c:"#3f3a37",t:"#cfcfc5",a:6,w:2.25},"Enter","PgUp"],
          [{w:2.25},"Shift",{c:"#cfcfc5",t:"#3f3a37",a:4},"Z","X","C","V","B","N","M","<\\n,",">\\n.","?\\n/",{c:"#3f3a37",t:"#cfcfc5",a:6,w:1.75},"Shift",{c:"#dec19b",t:"#3f3a37",a:7},"↑",{c:"#3f3a37",t:"#cfcfc5",a:6},"PgDn"],
          [{w:1.25},"Ctrl",{w:1.25},"Win",{w:1.25},"Alt",{c:"#dec19b",t:"#3f3a37",a:7,w:6.25},"",{c:"#3f3a37",t:"#cfcfc5",a:6},"Alt","Fn","Ctrl",{c:"#dec19b",t:"#3f3a37",a:7},"←","↓","→"]`
  },
  {
    id: "hhkb",
    name: "HHKB Professional (60%)",
    category: "60%",
    kle: `[{c:"#b2b3b5"},"Esc",{c:"#cbc8c3"},"!\\n1","@\\n2","#\\n3","$\\n4","%\\n5","^\\n6","&\\n7","*\\n8","(\\n9",")\\n0","_\\n-","+\\n=","|\\n\\\\","~\\n\`"],
          [{c:"#b2b3b5", w:1.5},"Tab",{c:"#cbc8c3"},"Q","W","E","R","T","Y","U","I","O","P","{\\n[","}\\n]",{c:"#b2b3b5",w:1.5},"Backspace"],
          [{w:1.75},"Ctrl",{c:"#cbc8c3"},"A","S","D","F","G","H","J","K","L",":\\n;","\\"\\n'",{c:"#b2b3b5",w:2.25},"Enter"],
          [{w:2.25},"Shift",{c:"#cbc8c3"},"Z","X","C","V","B","N","M","<\\n,",">\\n.","?\\n/",{c:"#b2b3b5",w:1.75},"Shift","Fn"],
          [{x:1.5},"Alt",{w:1.5},"Win",{c:"#cbc8c3",a:7,w:6},"",{c:"#b2b3b5",a:4,w:1.5},"Win","Alt"]`
  },
  {
    id: "modelm",
    name: "IBM Model M (Vintage)",
    category: "Fullsize",
    kle: `[{c:"#b9afa3"},"Esc",{x:1,c:"#fdf5f3"},"F1","F2","F3","F4",{x:0.5,c:"#b9afa3"},"F5","F6","F7","F8",{x:0.5,c:"#fdf5f3"},"F9","F10","F11","F12",{x:0.25,c:"#b9afa3"},"PrtSc","Scroll Lock","Pause\\nBreak"],
          [{y:1,c:"#fdf5f3"},"~\\n\`","!\\n1","@\\n2","#\\n3","$\\n4","%\\n5","^\\n6","&\\n7","*\\n8","(\\n9",")\\n0","_\\n-","+\\n=",{c:"#b9afa3",w:2},"Backspace",{x:0.25},"Insert","Home","PgUp",{x:0.25},"Num Lock","/","*","-"],
          [{w:1.5},"Tab",{c:"#fdf5f3"},"Q","W","E","R","T","Y","U","I","O","P","{\\n[","}\\n]",{w:1.5},"|\\n\\\\",{x:0.25,c:"#b9afa3"},"Delete","End","PgDn",{x:0.25,c:"#fdf5f3"},"7\\nHome","8\\n↑","9\\nPgUp",{c:"#b9afa3",h:2},"+"],
          [{w:1.75},"Caps Lock",{c:"#fdf5f3"},"A","S","D","F","G","H","J","K","L",":\\n;","\\"\\n'",{c:"#b9afa3",w:2.25},"Enter",{x:3.5,c:"#fdf5f3"},"4\\n←","5","6\\n→"],
          [{c:"#b9afa3",w:2.25},"Shift",{c:"#fdf5f3"},"Z","X","C","V","B","N","M","<\\n,",">\\n.","?\\n/",{c:"#b9afa3",w:2.75},"Shift",{x:1.25},"↑",{x:1.25,c:"#fdf5f3"},"1\\nEnd","2\\n↓","3\\nPgDn",{c:"#b9afa3",h:2},"Enter"],
          [{w:1.5},"Ctrl",{x:1,w:1.5},"Alt",{c:"#fdf5f3",a:7,w:7},"",{c:"#b9afa3",a:4,w:1.5},"Alt",{x:1,w:1.5},"Ctrl",{x:0.25},"←","↓","→",{x:0.25,c:"#fdf5f3",w:2},"0\\nIns",".\\nDel"]`
  },
  {
    id: "mizu_19x",
    name: "Mizu KBD19X (96% Compact)",
    category: "Fullsize",
    kle: `[{c:"#f8f7f3",t:"#243746"},"Esc",{x:0.25,c:"#b7d8eb"},"F1","F2","F3","F4",{x:0.25,c:"#243746",t:"#f8f7f3"},"F5","F6","F7","F8",{x:0.25,c:"#b7d8eb",t:"#243746"},"F9","F10","F11","F12",{x:0.25,c:"#243746",t:"#f8f7f3"},"Delete",{x:0.5},"PrtSc","Pause\\nBreak","Insert","Home"],
          [{y:0.25,c:"#b7d8eb",t:"#243746"},"~\\n\`",{t:"#000000"},"!\\n1",{t:"#243746"},"@\\n2","#\\n3","$\\n4","%\\n5","^\\n6","&\\n7","*\\n8","(\\n9",")\\n0","_\\n-","+\\n=",{c:"#243746",t:"#f8f7f3",w:2},"Backspace",{x:0.5},"Num Lock","/","*","-"],
          [{w:1.5},"Tab",{c:"#b7d8eb",t:"#243746"},"Q","W","E","R","T","Y","U","I","O","P","{\\n[","}\\n]",{w:1.5},"|\\n\\\\",{x:0.5},"7\\nHome","8\\n↑","9\\nPgUp",{c:"#243746",t:"#f8f7f3",h:2},"+"],
          [{w:1.75},"Caps Lock",{c:"#b7d8eb",t:"#243746"},"A","S","D","F","G","H","J","K","L",":\\n;","\\"\\n'",{c:"#f8f7f3",t:"#000000",w:2.25},"Enter",{x:0.5,c:"#b7d8eb",t:"#243746"},"4\\n←","5","6\\n→"],
          [{c:"#243746",t:"#f8f7f3",w:2.25},"Shift",{c:"#b7d8eb",t:"#243746"},"Z","X","C","V","B","N","M","<\\n,",">\\n.","?\\n/",{c:"#243746",t:"#f8f7f3",w:1.75},"Shift",{x:1.5,c:"#b7d8eb",t:"#243746"},"1\\nEnd","2\\n↓","3\\nPgDn",{c:"#f8f7f3",t:"#000000",h:2},"Enter"],
          [{y:-0.75,x:14.25},"↑"],
          [{y:-0.25,c:"#243746",t:"#f8f7f3",w:1.25},"Ctrl","Win",{w:1.25},"Alt",{c:"#f8f7f3",t:"#000000",a:7,w:6.25},"",{c:"#243746",t:"#f8f7f3",a:4},"Alt","Win",{w:1.25},"Ctrl",{x:3.5,c:"#b7d8eb",t:"#243746"},"0\\nIns",".\\nDel"],
          [{y:-0.75,x:13.25,c:"#f8f7f3",t:"#000000"},"←","↓","→"]`
  }
];

// 2. Case finish colors from kbsim-master
export const KEYBOARD_CASE_COLORS: CaseColorOption[] = [
  {
    id: "charcoal",
    name: "Charcoal Slate",
    background: "linear-gradient(137deg, #1c1e22 0%, #141518 100%)"
  },
  {
    id: "black",
    name: "Matte Black",
    background: "linear-gradient(360deg, rgba(65,65,65,1) 0%, rgba(42,42,42,1) 75%)"
  },
  {
    id: "gray",
    name: "Anodized Gray",
    background: "linear-gradient(137deg, rgba(182,186,185,1) 0%, rgba(178,178,178,1) 75%)"
  },
  {
    id: "silver",
    name: "Silver Aluminum",
    background: "linear-gradient(360deg, rgba(227,236,242,1) 0%, rgba(211,216,219,1) 75%)"
  },
  {
    id: "beige",
    name: "Retro Cream",
    background: "linear-gradient(360deg, rgba(239,228,226,1) 0%, rgba(221,213,212,1) 75%)"
  },
  {
    id: "rosegold",
    name: "Rose Gold",
    background: "linear-gradient(360deg, rgba(249,187,172,1) 0%, rgba(231,175,161,1) 75%)"
  }
];

// 3. ANSI Legends and Scancode Maps from kbsim-master
const ansiLegends: [string, string][] = [
  ["ESC",""],["F1",""],["F2",""],["F3",""],["F4",""],["F5",""],["F6",""],["F7",""],["F8",""],["F9",""],["F10",""],["F11",""],["F12",""],["PRTSC",""],["SCROLLLOCK",""],["PAUSE","BREAK"],["TILDE","BACK_QUOTE"],["EXCLAMATION","1"],["AT","2"],["HASH","3"],["DOLLAR","4"],["PERCENT","5"],["CIRCUMFLEX","6"],["AMPERSAND","7"],["ASTERISK","8"],["OPEN_PAREN","9"],["CLOSE_PAREN","0"],["UNDERSCORE","HYPHEN"],["ADD","EQUALS"],["BACKSPACE",""],["INSERT",""],["HOME",""],["PGUP",""],["NUMLOCK",""],["SLASH",""],["ASTERISK",""],["HYPHEN",""],["TAB",""],["Q",""],["W",""],["E",""],["R",""],["T",""],["Y",""],["U",""],["I",""],["O",""],["P",""],["OPEN_CURLY_BRACKET","OPEN_BRACKET"],["CLOSE_CURLY_BRACKET","CLOSE_BRACKET"],["PIPE","BACK_SLASH"],["DELETE",""],["END",""],["PGDN",""],["7","HOME"],["8","UP"],["9","PGUP"],["ADD",""],["CAPSLOCK",""],["A",""],["S",""],["D",""],["F",""],["G",""],["H",""],["J",""],["K",""],["L",""],["COLON","SEMICOLON"],["DOUBLE_QUOTE","QUOTE"],["ENTER",""],["4","LEFT"],["5",""],["6","RIGHT"],["SHIFT",""],["Z",""],["X",""],["C",""],["V",""],["B",""],["N",""],["M",""],["LESS_THAN","COMMA"],["GREATER_THAN","PERIOD"],["QUESTION","SLASH"],["SHIFT",""],["UP",""],["1","END"],["2","DOWN"],["3","PGDN"],["ENTER",""],["CTRL",""],["WIN",""],["ALT",""],["",""],["WIN",""],["MENU",""],["CTRL",""],["LEFT",""],["DOWN",""],["RIGHT",""],["0","INS"],["PERIOD","DEL"],
];

const ansiNames: string[] = [
  "ESC","F1","F2","F3","F4","F5","F6","F7","F8","F9","F10","F11","F12","PRTSC","SCROLLLOCK","PAUSE","BACK_QUOTE","1","2","3","4","5","6","7","8","9","0","MINUS","EQUALS","BACKSPACE","INSERT","HOME","PGUP","NUMLOCK","MINUS","MULTIPLY","SUBTRACT","TAB","Q","W","E","R","T","Y","U","I","O","P","OPEN_BRACKET","CLOSE_BRACKET","BACK_SLASH","DELETE","END","PGDN","NUMPAD7","NUMPAD8","NUMPAD9","ADD","CAPSLOCK","A","S","D","F","G","H","J","K","L","SEMICOLON","QUOTE","ENTER","NUMPAD4","NUMPAD5","NUMPAD6","SHIFT","Z","X","C","V","B","N","M","COMMA","PERIOD","SLASH","SHIFT","UP","NUMPAD1","NUMPAD2","NUMPAD3","ENTER","CTRL","WIN","ALT","SPACE","WIN","MENU","CTRL","LEFT","DOWN","RIGHT","NUMPAD0","DECIMAL",
];

const ansiMap: Record<string, string> = {};
ansiLegends.forEach((pair, idx) => {
  ansiMap[`${pair[0]},${pair[1]}`] = ansiNames[idx];
});

// Mapping from standard KeyboardEvent.code to ANSI key class name and Mechvibes scancode
export const CODE_TO_KEY_INFO: Record<string, { ansiName: string; scancode: string }> = {
  Escape: { ansiName: "ESC", scancode: "1" },
  F1: { ansiName: "F1", scancode: "59" },
  F2: { ansiName: "F2", scancode: "60" },
  F3: { ansiName: "F3", scancode: "61" },
  F4: { ansiName: "F4", scancode: "62" },
  F5: { ansiName: "F5", scancode: "63" },
  F6: { ansiName: "F6", scancode: "64" },
  F7: { ansiName: "F7", scancode: "65" },
  F8: { ansiName: "F8", scancode: "66" },
  F9: { ansiName: "F9", scancode: "67" },
  F10: { ansiName: "F10", scancode: "68" },
  F11: { ansiName: "F11", scancode: "87" },
  F12: { ansiName: "F12", scancode: "88" },
  PrintScreen: { ansiName: "PRTSC", scancode: "55" },
  ScrollLock: { ansiName: "SCROLLLOCK", scancode: "70" },
  Pause: { ansiName: "PAUSE", scancode: "69" },

  Backquote: { ansiName: "BACK_QUOTE", scancode: "41" },
  Digit1: { ansiName: "1", scancode: "2" },
  Digit2: { ansiName: "2", scancode: "3" },
  Digit3: { ansiName: "3", scancode: "4" },
  Digit4: { ansiName: "4", scancode: "5" },
  Digit5: { ansiName: "5", scancode: "6" },
  Digit6: { ansiName: "6", scancode: "7" },
  Digit7: { ansiName: "7", scancode: "8" },
  Digit8: { ansiName: "8", scancode: "9" },
  Digit9: { ansiName: "9", scancode: "10" },
  Digit0: { ansiName: "0", scancode: "11" },
  Minus: { ansiName: "MINUS", scancode: "12" },
  Equal: { ansiName: "EQUALS", scancode: "13" },
  Backspace: { ansiName: "BACKSPACE", scancode: "14" },

  Insert: { ansiName: "INSERT", scancode: "82" },
  Home: { ansiName: "HOME", scancode: "71" },
  PageUp: { ansiName: "PGUP", scancode: "73" },
  Delete: { ansiName: "DELETE", scancode: "83" },
  End: { ansiName: "END", scancode: "79" },
  PageDown: { ansiName: "PGDN", scancode: "81" },

  Tab: { ansiName: "TAB", scancode: "15" },
  KeyQ: { ansiName: "Q", scancode: "16" },
  KeyW: { ansiName: "W", scancode: "17" },
  KeyE: { ansiName: "E", scancode: "18" },
  KeyR: { ansiName: "R", scancode: "19" },
  KeyT: { ansiName: "T", scancode: "20" },
  KeyY: { ansiName: "Y", scancode: "21" },
  KeyU: { ansiName: "U", scancode: "22" },
  KeyI: { ansiName: "I", scancode: "23" },
  KeyO: { ansiName: "O", scancode: "24" },
  KeyP: { ansiName: "P", scancode: "25" },
  BracketLeft: { ansiName: "OPEN_BRACKET", scancode: "26" },
  BracketRight: { ansiName: "CLOSE_BRACKET", scancode: "27" },
  Backslash: { ansiName: "BACK_SLASH", scancode: "43" },

  CapsLock: { ansiName: "CAPSLOCK", scancode: "58" },
  KeyA: { ansiName: "A", scancode: "30" },
  KeyS: { ansiName: "S", scancode: "31" },
  KeyD: { ansiName: "D", scancode: "32" },
  KeyF: { ansiName: "F", scancode: "33" },
  KeyG: { ansiName: "G", scancode: "34" },
  KeyH: { ansiName: "H", scancode: "35" },
  KeyJ: { ansiName: "J", scancode: "36" },
  KeyK: { ansiName: "K", scancode: "37" },
  KeyL: { ansiName: "L", scancode: "38" },
  Semicolon: { ansiName: "SEMICOLON", scancode: "39" },
  Quote: { ansiName: "QUOTE", scancode: "40" },
  Enter: { ansiName: "ENTER", scancode: "28" },

  ShiftLeft: { ansiName: "SHIFT", scancode: "42" },
  KeyZ: { ansiName: "Z", scancode: "44" },
  KeyX: { ansiName: "X", scancode: "45" },
  KeyC: { ansiName: "C", scancode: "46" },
  KeyV: { ansiName: "V", scancode: "47" },
  KeyB: { ansiName: "B", scancode: "48" },
  KeyN: { ansiName: "N", scancode: "49" },
  KeyM: { ansiName: "M", scancode: "50" },
  Comma: { ansiName: "COMMA", scancode: "51" },
  Period: { ansiName: "PERIOD", scancode: "52" },
  Slash: { ansiName: "SLASH", scancode: "53" },
  ShiftRight: { ansiName: "SHIFT", scancode: "54" },

  ControlLeft: { ansiName: "CTRL", scancode: "29" },
  MetaLeft: { ansiName: "WIN", scancode: "3675" },
  AltLeft: { ansiName: "ALT", scancode: "56" },
  Space: { ansiName: "SPACE", scancode: "57" },
  AltRight: { ansiName: "ALT", scancode: "3640" },
  MetaRight: { ansiName: "WIN", scancode: "3676" },
  ContextMenu: { ansiName: "MENU", scancode: "3677" },
  ControlRight: { ansiName: "CTRL", scancode: "3613" },

  ArrowUp: { ansiName: "UP", scancode: "72" },
  ArrowLeft: { ansiName: "LEFT", scancode: "75" },
  ArrowDown: { ansiName: "DOWN", scancode: "80" },
  ArrowRight: { ansiName: "RIGHT", scancode: "77" },

  NumLock: { ansiName: "NUMLOCK", scancode: "69" },
  NumpadDivide: { ansiName: "SLASH", scancode: "3637" },
  NumpadMultiply: { ansiName: "MULTIPLY", scancode: "55" },
  NumpadSubtract: { ansiName: "SUBTRACT", scancode: "74" },
  Numpad7: { ansiName: "NUMPAD7", scancode: "71" },
  Numpad8: { ansiName: "NUMPAD8", scancode: "72" },
  Numpad9: { ansiName: "NUMPAD9", scancode: "73" },
  NumpadAdd: { ansiName: "ADD", scancode: "78" },
  Numpad4: { ansiName: "NUMPAD4", scancode: "75" },
  Numpad5: { ansiName: "NUMPAD5", scancode: "76" },
  Numpad6: { ansiName: "NUMPAD6", scancode: "77" },
  Numpad1: { ansiName: "NUMPAD1", scancode: "79" },
  Numpad2: { ansiName: "NUMPAD2", scancode: "80" },
  Numpad3: { ansiName: "NUMPAD3", scancode: "81" },
  NumpadEnter: { ansiName: "ENTER", scancode: "3612" },
  Numpad0: { ansiName: "NUMPAD0", scancode: "82" },
  NumpadDecimal: { ansiName: "DECIMAL", scancode: "83" },
};

function parseEscapedChars(str: string): string {
  let parsedStr = "";
  for (let i = 0; i < str.length; i++) {
    if (str.charAt(i) === '\\' && i !== str.length - 1) {
      i++;
    }
    parsedStr += str.charAt(i);
  }
  return parsedStr;
}

function parseSpecialSymbol(char: string): string | undefined {
  const map: Record<string, string> = {
    '~': 'TILDE', '`': 'BACK_QUOTE', '!': 'EXCLAMATION', '@': 'AT', '#': 'HASH',
    '$': 'DOLLAR', '%': 'PERCENT', '^': 'CIRCUMFLEX', '&': 'AMPERSAND', '*': 'ASTERISK',
    '(': 'OPEN_PAREN', ')': 'CLOSE_PAREN', '-': 'HYPHEN', '_': 'UNDERSCORE',
    '=': 'EQUALS', '+': 'ADD', '\\': 'BACK_SLASH', '{': 'OPEN_CURLY_BRACKET',
    '[': 'OPEN_BRACKET', '}': 'CLOSE_CURLY_BRACKET', ']': 'CLOSE_BRACKET',
    '|': 'PIPE', ':': 'COLON', ';': 'SEMICOLON', '"': 'DOUBLE_QUOTE',
    "'": 'QUOTE', '<': 'LESS_THAN', ',': 'COMMA', '>': 'GREATER_THAN',
    '.': 'PERIOD', '?': 'QUESTION', '/': 'SLASH', '↑': 'UP', '←': 'LEFT',
    '↓': 'DOWN', '→': 'RIGHT'
  };
  return map[char];
}

function parseLegends(toplegend: string, bottomlegend: string): string | undefined {
  let formatTop = toplegend.replace(/\s/g, '').toUpperCase();
  if (formatTop.length === 1 && !formatTop.match(/^[a-z0-9]+$/i)) {
    const sym = parseSpecialSymbol(formatTop);
    if (sym) formatTop = sym;
  }
  let formatBottom = bottomlegend.replace(/\s/g, '').toUpperCase();
  if (formatBottom.length === 1 && !formatBottom.match(/^[a-z0-9]+$/i)) {
    const sym = parseSpecialSymbol(formatBottom);
    if (sym) formatBottom = sym;
  }

  const key = `${formatTop},${formatBottom}`;
  return ansiMap[key];
}

export function shadeColor(color: string, percent: number): string {
  if (!color || color.charAt(0) !== '#' || color.length < 7) {
    return color || '#ffffff';
  }
  let R = parseInt(color.substring(1, 3), 16);
  let G = parseInt(color.substring(3, 5), 16);
  let B = parseInt(color.substring(5, 7), 16);

  R = Math.min(255, Math.floor(R * (100 + percent) / 100));
  G = Math.min(255, Math.floor(G * (100 + percent) / 100));
  B = Math.min(255, Math.floor(B * (100 + percent) / 100));

  const RR = R.toString(16).padStart(2, '0');
  const GG = G.toString(16).padStart(2, '0');
  const BB = B.toString(16).padStart(2, '0');
  return `#${RR}${GG}${BB}`;
}

/**
 * Parses KLE string into structured layout with coordinates, widths, and colors
 */
export function parseKLELayout(id: string, name: string, kleString: string): ParsedKeyboardLayout {
  const defaultKeyColor = "#d7d6d2";
  const defaultTextColor = "#333333";

  const rows = kleString.split(/\r\n|\r|\n/).filter(line => line.trim().length > 0);
  const parsedRows: any[][] = [];

  for (const row of rows) {
    const tokens = row.match(/(["'])(?:(?=(\\?))\2.)*?\1|([{])(?:(?=(\\?))\2.)*?([}])/g);
    if (tokens) {
      parsedRows.push(tokens);
    }
  }

  const keys: KeyCapData[] = [];
  const keyLocations: Record<string, KeyCapData[]> = {};
  let keycount = 0;

  let keyInfo = {
    keyid: 0,
    class: "",
    legend: "",
    sublegend: "",
    x: 0.0,
    y: 0.0,
    width: 1.0,
    height: 1.0,
    keytopcolor: shadeColor(defaultKeyColor, 10),
    keybordercolor: defaultKeyColor,
    textcolor: defaultTextColor,
  };

  for (let r = 0; r < parsedRows.length; r++) {
    let formatNextKey = false;
    if (r !== 0) {
      keyInfo = {
        keyid: keycount,
        class: "",
        legend: "",
        sublegend: "",
        x: 0.0,
        y: keyInfo.y + 1,
        width: 1.0,
        height: 1.0,
        keytopcolor: keyInfo.keytopcolor,
        keybordercolor: keyInfo.keybordercolor,
        textcolor: keyInfo.textcolor,
      };
    }

    for (let c = 0; c < parsedRows[r].length; c++) {
      const token = parsedRows[r][c];

      if (!formatNextKey && c !== 0) {
        keyInfo = {
          keyid: keycount,
          class: "",
          legend: "",
          sublegend: "",
          x: keyInfo.x + keyInfo.width,
          y: keyInfo.y,
          width: 1.0,
          height: 1.0,
          keytopcolor: keyInfo.keytopcolor,
          keybordercolor: keyInfo.keybordercolor,
          textcolor: keyInfo.textcolor,
        };
      }

      if (token.startsWith("{") && token.endsWith("}")) {
        const body = token.substring(1, token.length - 1).replace(/\s/g, '');
        const tuples = body.split(",");
        for (const t of tuples) {
          const parts = t.split(":");
          if (parts.length === 2) {
            const prop = parts[0];
            let val = parts[1];
            if (val.startsWith('"') && val.endsWith('"')) {
              val = val.substring(1, val.length - 1);
            }

            switch (prop) {
              case 'w':
                keyInfo.width = parseFloat(val);
                break;
              case 'h':
                keyInfo.height = parseFloat(val);
                break;
              case 'x':
                keyInfo.x += parseFloat(val);
                break;
              case 'y':
                keyInfo.y += parseFloat(val);
                break;
              case 'c':
                keyInfo.keybordercolor = val;
                keyInfo.keytopcolor = shadeColor(val, 10);
                break;
              case 't':
                keyInfo.textcolor = val;
                break;
            }
          }
        }
        formatNextKey = true;
      } else if (token.startsWith('"') && token.endsWith('"')) {
        let content = token.substring(1, token.length - 1);
        const parts = content.split("\\n");
        if (parts.length === 2) {
          keyInfo.sublegend = parseEscapedChars(parts[1]);
        } else {
          keyInfo.sublegend = "";
        }
        keyInfo.legend = parseEscapedChars(parts[0]);

        const primary = parseLegends(keyInfo.legend, keyInfo.sublegend) || keyInfo.legend.toUpperCase();
        
        const finalKey: KeyCapData = {
          keyid: keycount++,
          class: primary,
          legend: keyInfo.legend,
          sublegend: keyInfo.sublegend,
          x: keyInfo.x,
          y: keyInfo.y,
          width: keyInfo.width,
          height: keyInfo.height,
          keytopcolor: keyInfo.keytopcolor,
          keybordercolor: keyInfo.keybordercolor,
          textcolor: keyInfo.textcolor
        };

        keys.push(finalKey);

        if (!keyLocations[primary]) {
          keyLocations[primary] = [];
        }
        keyLocations[primary].push(finalKey);

        formatNextKey = false;
      }
    }
  }

  let maxX = 0;
  let maxY = 0;
  for (const k of keys) {
    if (k.x + k.width > maxX) maxX = k.x + k.width;
    if (k.y + k.height > maxY) maxY = k.y + k.height;
  }

  return {
    id,
    name,
    keys,
    keyLocations,
    keyboardWidth: maxX,
    keyboardHeight: maxY
  };
}

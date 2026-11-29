export type Sprite = { rows: string[]; palette: Record<string, string> };

export const DUCK: Sprite = {
  rows: [
    "..............",
    ".....YYYY.....",
    "....YYYYYY....",
    "....YKYYYY....",
    "..OOYYYYYY....",
    "..OOOYYYYY....",
    ".....YYYY.....",
    "...YYYYYYYY...",
    "..YYYYYYYYYY..",
    "..YYYYYYYYYYY.",
    "...YYYYYYYYYS.",
    "....SSSSSSS...",
  ],
  palette: { Y: "#F2D34F", S: "#D9A93A", O: "#E58A2B", K: "#11120F" },
};

export const MASCOT: Sprite = {
  rows: [
    "...K......K...",
    "..KKK....KKK..",
    "..KKKKKKKKKK..",
    ".KKKKKKKKKKKK.",
    ".KKWWKKKKWWKK.",
    ".KKWWKKKKWWKK.",
    ".KKKKKKKKKKKK.",
    "..KK.KKKK.KK..",
  ],
  palette: { K: "#11120F", W: "#F4F1E6" },
};

export const INTERN: Sprite = {
  rows: [
    "...KKKK...",
    "..KKKKKK..",
    ".KKKKKKKK.",
    ".KSSSSSSK.",
    ".KSKSSKSK.",
    ".KSSSSSSK.",
    "..SSSKSS..",
    "...SSSS...",
    ".WWWSSWWW.",
    "WWWWWWWWWW",
    "WWWWWWWWWW",
  ],
  palette: { K: "#11120F", S: "#F1CBA4", W: "#F4F1E6" },
};

export const TROPHY: Sprite = {
  rows: [
    ".YYYYYYYY.",
    "YYYYYYYYYY",
    "Y.YYYYYY.Y",
    "Y.YYYYYY.Y",
    ".YYYYYYYY.",
    "..YYYYYY..",
    "...YYYY...",
    "....YY....",
    "....YY....",
    "..YYYYYY..",
    ".YYYYYYYY.",
  ],
  palette: { Y: "#F2D34F" },
};
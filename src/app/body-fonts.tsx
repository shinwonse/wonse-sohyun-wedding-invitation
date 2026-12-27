import { Gowun_Batang, Nanum_Myeongjo, Nanum_Pen_Script, Playfair_Display, Sacramento } from "next/font/google";

const myeongjo = Nanum_Myeongjo({ weight: ["400", "700"], preload: false });
const batang = Gowun_Batang({ weight: ["400", "700"], preload: false });
const playfair = Playfair_Display({ weight: "400", preload: false });
const signature = Sacramento({ weight: "400", preload: false });
const pen = Nanum_Pen_Script({ weight: "400", preload: false });

export default function BodyFonts() {
  return (
    <>
      <style>{`:root {
        --invitation-serif: ${myeongjo.style.fontFamily}, ${batang.style.fontFamily};
        --font-playfair: ${playfair.style.fontFamily};
        --invitation-signature: ${signature.style.fontFamily};
        --invitation-pen: ${pen.style.fontFamily};
      }`}</style>
      <link
        rel="stylesheet"
        href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard-dynamic-subset.min.css"
      />
    </>
  );
}

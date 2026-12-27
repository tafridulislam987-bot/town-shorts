import React from "react";
import { Composition } from "remotion";
import { MainShort } from "./MainShort";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MainShort"
        component={MainShort}
        fps={30}
        durationInFrames={120}
        width={1080}
        height={1920}
      />
    </>
  );
};

import React from "react";
import { Composition } from "remotion";
import { MainShort } from "./MainShort";
import { DURATION_FRAMES, FPS } from "./styleConfig";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MainShort"
        component={MainShort}
        fps={FPS}
        durationInFrames={DURATION_FRAMES}
        width={1080}
        height={1920}
      />
    </>
  );
};

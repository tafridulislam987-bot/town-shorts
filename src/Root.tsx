import React from "react";
import { Composition } from "remotion";
import { MainShort } from "./MainShort";
import { FPS } from "./styleConfig";
import { DURATION_FRAMES } from "./duration.generated";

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

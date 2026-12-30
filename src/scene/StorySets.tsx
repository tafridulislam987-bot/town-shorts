import React from "react";
import { useCurrentFrame } from "remotion";
import { getShotAtFrame as getShot, getShotProgress } from "./shots";
import { TownSwoop } from "./town";
import { HallwayIntro, KitchenFridge, PorchNight, HallwayResident, HallwayWet, HallwayMorning } from "./setsHouse";
import { VanceRoom, VanceYardBroom, VanceWindowSnow, Bedroom, Doorknob, PorchMorning, MomRoom } from "./setsStory";

// Scene router: one isolated set per shot, chosen by the word-anchored shot plan.
export const StorySets: React.FC = () => {
  const frame = useCurrentFrame();
  const shot = getShot(frame);
  const progress = getShotProgress(frame);
  const props = { frame, shot, progress };
  switch (shot.scene) {
    case "town_swoop":
      return <TownSwoop frame={frame} />;
    case "hallway_intro":
      return <HallwayIntro {...props} />;
    case "kitchen_fridge":
      return <KitchenFridge {...props} />;
    case "porch_night":
      return <PorchNight {...props} />;
    case "hallway_resident":
      return <HallwayResident {...props} />;
    case "vance_room":
      return <VanceRoom {...props} />;
    case "vance_yard_broom":
      return <VanceYardBroom {...props} />;
    case "vance_window_snow":
      return <VanceWindowSnow {...props} />;
    case "bedroom":
      return <Bedroom {...props} />;
    case "doorknob":
      return <Doorknob {...props} />;
    case "mom_room":
      return <MomRoom {...props} />;
    case "hallway_wet":
      return <HallwayWet {...props} />;
    case "hallway_morning":
      return <HallwayMorning {...props} />;
    case "porch_morning":
      return <PorchMorning {...props} />;
    default:
      return null;
  }
};

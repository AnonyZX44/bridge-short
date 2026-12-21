import React from "react";
import { Composition, registerRoot } from "remotion";
import { RenderTest } from "./RenderTest";
import { OtwTeleport } from "./OtwVideo";
import { DailyReward } from "./DailyVideo";
const Root: React.FC = () => (
  <>
    <Composition id="RenderTest" component={RenderTest} durationInFrames={300} fps={30} width={1080} height={1920} />
    <Composition id="OtwTeleport" component={OtwTeleport} durationInFrames={2700} fps={45} width={1080} height={1920} />
    <Composition id="DailyReward1000" component={DailyReward} durationInFrames={2250} fps={30} width={1080} height={1920} />
  </>
);
registerRoot(Root);

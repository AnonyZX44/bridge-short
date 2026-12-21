import React from "react";
import { Composition, registerRoot } from "remotion";
import { LampuTakutGelap } from "./LampuVideo";
const Root: React.FC = () => (
  <Composition id="LampuTakutGelap" component={LampuTakutGelap} durationInFrames={1860} fps={30} width={1080} height={1920} />
);
registerRoot(Root);

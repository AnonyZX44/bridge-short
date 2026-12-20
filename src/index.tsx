import React from "react";
import { Composition, registerRoot } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { RenderTest } from "./RenderTest";

const Root: React.FC = () => (
  <>
    <Composition
      id="BridgeShort"
      component={BridgeShort}
      durationInFrames={BRIDGE_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="RenderTest"
      component={RenderTest}
      durationInFrames={300}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);

registerRoot(Root);

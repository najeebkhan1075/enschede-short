import React from "react";
import { Composition } from "remotion";
import { EnschedeShort, ENSCHEDE_FRAMES } from "./videos/enschede/Bridge";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="EnschedeShort" component={EnschedeShort} durationInFrames={ENSCHEDE_FRAMES} fps={30} width={1080} height={1920} />
  </>
);

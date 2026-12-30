import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setChromiumOpenGlRenderer("swangle");
Config.setVideoImageFormat("jpeg");
// Soft-shadow + post stack frames can take longer than 30 s on software GL.
Config.setDelayRenderTimeoutInMilliseconds(120000);

import { alternatives, type Comparison } from "@/lib/routing";

self.onmessage = ({ data }: MessageEvent<Comparison>) => {
  self.postMessage(alternatives(data));
};

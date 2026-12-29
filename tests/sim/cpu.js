// Own computing time in ms: other programs on the same machine do not count.
export const cpu = () => process.cpuUsage().user / 1000;

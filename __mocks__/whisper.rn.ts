export const initWhisper = async () => ({
  transcribe: () => ({
    stop: () => {},
    promise: Promise.resolve({ result: 'test transcription', segments: [] }),
  }),
  release: async () => {},
});

export const releaseAllWhisper = async () => {};

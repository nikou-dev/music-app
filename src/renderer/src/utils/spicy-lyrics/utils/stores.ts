type Store<T> = {
  get: () => T;
  set: (value: T) => void;
  subscribe: (callback: (value: T) => void) => () => void;
};

function createStore<T>(initialValue: T): Store<T> {
  let value = initialValue;
  const subscribers = new Set<(value: T) => void>();

  return {
    get: () => value,
    set: (nextValue) => {
      if (Object.is(value, nextValue)) return;

      value = nextValue;

      for (const subscriber of subscribers) {
        subscriber(value);
      }
    },
    subscribe: (callback) => {
      subscribers.add(callback);
      return () => subscribers.delete(callback);
    },
  };
}

export const $currentLyricsType = createStore<
  "Syllable" | "Line" | "Static" | "None"
>("Syllable");

export const $rendererVisualStyle = createStore("spicy");

export function isBloomRenderer(): boolean {
  return $rendererVisualStyle.get() === "bloom";
}

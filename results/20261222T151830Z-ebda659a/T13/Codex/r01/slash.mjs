const WINDUP = 2;
const HOLD = 4;

export function createSlash(clock, effects, strike) {
  let current = null;

  function cast() {
    if (current || effects.count('stun')) return false;
    // 打断后可立即重开，即使阶段相同，旧回调也不能作用于新刀。
    const slash = { phase: 'windup', revokeArmor: null };
    current = slash;
    clock.after(WINDUP, () => {
      if (current !== slash) return;
      slash.phase = 'charged';
      slash.revokeArmor = effects.grant('armor', HOLD);
    });
    clock.after(WINDUP + HOLD, () => {
      if (current !== slash) return;
      current = null;
      strike(120);
    });
    return true;
  }

  function interrupt() {
    if (!current) return false;
    current.revokeArmor?.();
    current = null;
    return true;
  }

  return { cast, interrupt, phase: () => current?.phase ?? 'idle' };
}

// Login aliases are deterministic; users enter only their familiar username.
// The reserved .invalid suffix is not a real mailbox. Password recovery is administrative.
export function accountEmail(value) {
  const name=String(value??'').trim().toLowerCase();
  if(!/^[a-z0-9][a-z0-9._-]{0,63}$/.test(name) || name.includes('..') || name.endsWith('.')) return null;
  return name+'@portal2cia.invalid';
}

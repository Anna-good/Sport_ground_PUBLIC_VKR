export const isEmail = (v: string): boolean => /^\S+@\S+\.\S+$/.test(v.trim());

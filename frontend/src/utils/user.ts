// Small name helpers for the greeting. The greeting shows the first
// name only ("Hi Muhammad"), never the full name: the first word of
// the stored name, or the whole name when it has no spaces. A blank
// name falls back to "there", so the greeting reads "Hi there".
export function firstNameOf(fullName: string): string {
  const first = fullName.trim().split(/\s+/)[0];
  return first === undefined || first === '' ? 'there' : first;
}

// The initials in the header avatar: the first letters of the first
// two words, uppercased ("Muhammad Masab" -> "MM"). A single-word
// name gives one initial, a blank name gives none, so the avatar can
// show a person icon instead.
export function initialsOf(fullName: string): string {
  return fullName
    .trim()
    .split(/\s+/)
    .filter((word) => word !== '')
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
}

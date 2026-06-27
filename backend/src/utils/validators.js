/**
 * Returns true if the string looks like a valid e-mail address.
 * @param {string} email
 * @returns {boolean}
 */
export const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

/**
 * Validates password strength.
 * Rules: ≥6 chars, 1 uppercase, 1 lowercase, 1 digit, 1 special character.
 *
 * @param {string} password
 * @returns {string|null}  Error message, or null when password is valid.
 */
export const isStrongPassword = (password) => {
  if (!password || password.length < 6)
    return "Password should have at least 6 characters.";
  if (!/[A-Z]/.test(password))
    return "Password must include at least one uppercase letter.";
  if (!/[a-z]/.test(password))
    return "Password must include at least one lowercase letter.";
  if (!/[0-9]/.test(password))
    return "Password must include at least one digit.";
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password))
    return "Password must include at least one special character.";
  return null;
};
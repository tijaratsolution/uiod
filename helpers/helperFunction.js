const generateRandom16CharString = ()=> {
  const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const LOWER = "abcdefghijklmnopqrstuvwxyz";
  const DIGITS = "0123456789";
  const SPECIAL = "!@#$%^&*()-_=+[]{}<>?";
  const ALL = UPPER + LOWER + DIGITS + SPECIAL;
  let result = [];
  // guarantee at least one of each
  result.push(UPPER[Math.floor(Math.random() * UPPER.length)]);
  result.push(LOWER[Math.floor(Math.random() * LOWER.length)]);
  result.push(DIGITS[Math.floor(Math.random() * DIGITS.length)]);
  result.push(SPECIAL[Math.floor(Math.random() * SPECIAL.length)]);
  // fill remaining characters
  for (let i = 4; i < 16; i++) {
    result.push(ALL[Math.floor(Math.random() * ALL.length)]);
  }
  // shuffle (Fisher–Yates)
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result.join("");
}
function generateFileName() {
  const letters = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const alphaNum = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

  // first 5 letters
  let firstPart = "";
  for (let i = 0; i < 5; i++) {
    firstPart += letters.charAt(Math.floor(Math.random() * letters.length));
  }

  // next random mixed letters + numbers (length = 8)
  let secondPart = "";
  for (let i = 0; i < 8; i++) {
    secondPart += alphaNum.charAt(Math.floor(Math.random() * alphaNum.length));
  }

  return firstPart + secondPart;
}


module.exports = {generateRandom16CharString, generateFileName}


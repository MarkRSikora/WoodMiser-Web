class clsLength {
  constructor() {
    this.origString = '';
    this.parsedString = '';

    this.posFeetIndicator = -1;
    this.posInchIndicator = -1;
    this.posFractionIndicator = -1;

    this.strFeet = '';
    this.strInches = '';
    this.strFractionNum = '';
    this.strFractionDen = '';

    this.errorFlag = false;
    this.errorMsg = '';

    this.isNegative = false;

    this.numFeet = 0;
    this.numInches = 0;
    this.fractionNum = 0;
    this.fractionDen = 0;

    this.inchFraction = 0;
  }
}

function bestFraction(decAmount, denomSpec = '/BEST') {
  const result = { numerator: 0, denominator: 1 };

  if (!denomSpec || denomSpec.toUpperCase() === '/0') {
    return result;
  }

  const isBest = /best/i.test(denomSpec);
  const isAccurate = !/~/i.test(denomSpec);

  let denominators = [];

  if (isBest) {
    denominators = [2, 4, 8, 16, 32, 64];
  } else {
    const digits = denomSpec.match(/\d+/g);
    if (digits && digits.length > 0) {
      denominators = [parseInt(digits[0], 10)];
    }
  }

  const sign = decAmount < 0 ? -1 : 1;
  const absAmount = Math.abs(decAmount);

  // Accuracy = true and one denominator? Just multiply and return
  if (isAccurate && denominators.length === 1) {
    const d = denominators[0];
    result.numerator = sign * (absAmount * d);
    result.denominator = d;
    return result;
  }

  // Try to find best match
  let bestNumerator = 0;
  let bestDenominator = 1;
  let bestDifference = 1.0;

  for (let d of denominators) {
    for (let n = 0; n <= d; n++) {
      const current = n / d;
      const diff = Math.abs(current - absAmount);
      if (diff === 0) {
        return { numerator: sign * n, denominator: d };
      }
      if (!isAccurate && diff < bestDifference) {
        bestNumerator = n;
        bestDenominator = d;
        bestDifference = diff;
      }
    }
  }

  // If no perfect match, return best approximation (or accurate fallback)
  if (!isAccurate) {
    return { numerator: sign * bestNumerator, denominator: bestDenominator };
  } else {
    return {
      numerator: sign * (bestDenominator * absAmount),
      denominator: bestDenominator,
    };
  }
}

function reformatLength(inputString, formatSpec = 'SQ DQ /best') {
  const obj = parseLengthFromText(inputString);

  if (obj.errorFlag) {
    return obj.errorMsg;
  }

  return formatLength(obj, formatSpec);
}

function normalizeLength(objLength) {
  let totalInches = 0;
  let extraFeet = 0;

  // Step 1: Convert fraction if present, and clear it
  if (objLength.fractionDen !== 0) {
    totalInches = objLength.fractionNum / objLength.fractionDen;

    // Clear raw fraction parts to prevent re-normalization errors
    objLength.fractionNum = 0;
    objLength.fractionDen = 0;
    objLength.strFractionNum = '';
    objLength.strFractionDen = '';
    objLength.inchFraction = 0; // clear it too, just to be safe
  }

  // Step 2: Add whole inches
  totalInches += objLength.numInches;

  // Step 3: Roll over excess inches to feet
  if (totalInches >= 12) {
    extraFeet = Math.floor(totalInches / 12);
    totalInches -= extraFeet * 12;
  }

  // Step 4: Update feet and inches
  objLength.numFeet += extraFeet;
  objLength.numInches = totalInches;

  // Step 5: Update string representations
  objLength.strFeet = String(objLength.numFeet);
  objLength.strInches = totalInches.toFixed(4).replace(/\.?0+$/, '');
}

function convertToInches(obj) {
  const feet = obj.numFeet * 12;
  const inches = obj.numInches;
  const fraction =
    obj.fractionDen !== 0 ? obj.fractionNum / obj.fractionDen : 0;

  let total = feet + inches + fraction;
  if (obj.isNegative) total = -total;

  return total;
}

function parseLengthFromText(str) {
  /* The clsLength object we'll populate and return */
  const objLength = new clsLength();
  /* The characters that are illegal */
  const delChars = ',!@#$%^&*()_=+\\]}[{;:';
  /* The characters we want to trap and determine if legal or illegal */
  const trapChars = '/\'"-' + delChars;
  const CRLF = '\r\n';

  /* Aliases represent how the user may express feet and inch indicators */
  const aliasesFeet = ['ft.', 'feet', 'foot', 'ft', "'"];
  const aliasesInches = ['inches', 'inch', 'in.', 'in', '"'];

  if (typeof str !== 'string') {
    objLength.errorFlag = true;
    objLength.errorMsg = 'Input is not a string.';
    return objLength;
  }

  objLength.origString = str;

  // Normalize Unicode punctuation to plain ASCII
  str = str
    .replace(/[‘’]/g, "'") // curly apostrophes to straight
    .replace(/[“”]/g, '"') // curly quotes to straight
    .replace(/[–—]/g, '-'); // en/em dashes to hyphen

  let txt = str.trim();
  if (txt.startsWith("'")) {
    txt = txt.slice(1);
  }

  aliasesFeet.forEach((alias) => {
    const re = new RegExp(`\\b${escapeRegex(alias)}\\b`, 'gi');
    txt = txt.replace(re, " ' ");
  });

  aliasesInches.forEach((alias) => {
    const re = new RegExp(`\\b${escapeRegex(alias)}\\b`, 'gi');
    txt = txt.replace(re, ' " ');
  });

  for (let i = 0; i < trapChars.length; i++) {
    const ch = trapChars[i];
    const re = new RegExp(escapeRegex(ch), 'g');
    txt = txt.replace(re, ` ${ch} `);
  }

  let myTokens = txt.trim().split(/\s+/);
  let finalTokens = myTokens.filter((tok) => tok !== '');

  // Handle simple numeric input with no units, e.g., "2"
  if (
    finalTokens.length === 1 &&
    !finalTokens[0].includes("'") &&
    !finalTokens[0].includes('"') &&
    !finalTokens[0].includes('/') &&
    !isNaN(finalTokens[0])
  ) {
    finalTokens.push('"'); // Assume inches
  }

  let isNegative = false;
  if (finalTokens.length > 0 && finalTokens[0] === '-') {
    objLength.isNegative = true;
    isNegative = true;
    finalTokens.shift();
  }
  finalTokens = finalTokens.filter((tok) => tok !== '-');

  let nFeetSymbols = 0,
    posFeetSymbol = -1;
  let nInchSymbols = 0,
    posInchSymbol = -1;
  let nFractionSymbols = 0,
    posFractionSymbol = -1;

  let tmp = '';
  for (let i = 0; i < finalTokens.length; i++) {
    const token = finalTokens[i];
    for (let c of token) {
      if (delChars.includes(c)) {
        objLength.errorFlag = true;
        objLength.errorMsg = `In the string >${objLength.origString}< there is an invalid character of >${c}<`;
        return objLength;
      }
    }
    if (token === "'") {
      nFeetSymbols++;
      posFeetSymbol = i + 1;
    }
    if (token === '"') {
      nInchSymbols++;
      posInchSymbol = i + 1;
    }
    if (token === '/') {
      nFractionSymbols++;
      posFractionSymbol = i + 1;
    }
    tmp += ' ' + token;
  }

  objLength.parsedString = tmp.trim();

  /* Catch inch symbol before feet */
  if (
    posInchSymbol >= 0 &&
    posFeetSymbol >= 0 &&
    posInchSymbol < posFeetSymbol
  ) {
    // console.log('did the check and trapped');
    objLength.errorFlag = true;
    objLength.errorMsg =
      `In the length specification >${objLength.origString}<` +
      CRLF +
      `Parsed as >${objLength.parsedString}<` +
      CRLF +
      `The " symbol appears before the ' symbol, which is not allowed`;
    return objLength;
  }

  if (nFeetSymbols > 1) {
    objLength.errorFlag = true;
    objLength.errorMsg =
      `In the length specification >${objLength.origString}<` +
      CRLF +
      `Parsed as >${objLength.parsedString}<` +
      CRLF +
      `There are more than one ' symbols`;
    return objLength;
  }

  if (nInchSymbols > 1) {
    objLength.errorFlag = true;
    objLength.errorMsg =
      `In the length specification >${objLength.origString}<` +
      CRLF +
      `Parsed as >${objLength.parsedString}<` +
      CRLF +
      `There are more than one " symbols`;
    return objLength;
  }

  if (nFractionSymbols > 1) {
    objLength.errorFlag = true;
    objLength.errorMsg =
      `In the length specification >${objLength.origString}<` +
      CRLF +
      `Parsed as >${objLength.parsedString}<` +
      CRLF +
      `There are more than one / symbols`;
    return objLength;
  }

  if (posFeetSymbol > 0) {
    const iFeet = posFeetSymbol - 2;
    if (iFeet < 0 || isNaN(finalTokens[iFeet])) {
      objLength.errorFlag = true;
      objLength.errorMsg =
        `In the length specification >${objLength.origString}<` +
        CRLF +
        `Parsed as >${objLength.parsedString}<` +
        CRLF +
        `The feet symbol ' does not follow a numeric value.`;
      return objLength;
    }
  }

  if (
    posFractionSymbol > 0 &&
    posFeetSymbol > 0 &&
    posFractionSymbol < posFeetSymbol
  ) {
    objLength.errorFlag = true;
    objLength.errorMsg =
      `In the length specification >${objLength.origString}<` +
      CRLF +
      `Parsed as >${objLength.parsedString}<` +
      CRLF +
      `The / symbol is to the left of the feet symbol`;
    return objLength;
  }

  if (
    posFractionSymbol > 0 &&
    posInchSymbol > 0 &&
    posFractionSymbol > posInchSymbol
  ) {
    objLength.errorFlag = true;
    objLength.errorMsg =
      `In the length specification >${objLength.origString}<` +
      CRLF +
      `Parsed as >${objLength.parsedString}<` +
      CRLF +
      `The / symbol is to the right of the inch symbol`;
    return objLength;
  }

  let txtFeet = '',
    txtInches = '',
    txtNumerator = '',
    txtDenominator = '';

  if (posFractionSymbol > 0) {
    // FRACTIONAL CASE

    const iNum = posFractionSymbol - 2;
    if (iNum < 0 || isNaN(finalTokens[iNum])) {
      objLength.errorFlag = true;
      objLength.errorMsg =
        `In the length specification >${objLength.origString}<` +
        CRLF +
        `There is a missing or invalid fractional inch numerator.`;
      return objLength;
    }
    txtNumerator = finalTokens[iNum];

    const iDen = posFractionSymbol;
    if (iDen >= finalTokens.length || isNaN(finalTokens[iDen])) {
      objLength.errorFlag = true;
      objLength.errorMsg =
        `In the length specification >${objLength.origString}<` +
        CRLF +
        `There is a missing or invalid fractional inch denominator.`;
      return objLength;
    }
    txtDenominator = finalTokens[iDen];

    if (posFeetSymbol !== -1 && posFractionSymbol !== posFeetSymbol + 2) {
      const iInch = posFractionSymbol - 3;
      if (iInch >= 0 && !isNaN(finalTokens[iInch])) {
        txtInches = finalTokens[iInch];
      }
    } else if (posFeetSymbol === -1 && posFractionSymbol >= 2) {
      const iInch = posFractionSymbol - 3;
      if (iInch >= 0 && !isNaN(finalTokens[iInch])) {
        txtInches = finalTokens[iInch];
      }
    }

    // FEET - FIXED: include feet extraction when fraction present
    if (posFeetSymbol > 1) {
      const iFeet = posFeetSymbol - 2;
      if (!isNaN(finalTokens[iFeet])) {
        txtFeet = finalTokens[iFeet];
      } else {
        objLength.errorFlag = true;
        objLength.errorMsg =
          `In the length specification >${objLength.origString}<` +
          CRLF +
          `The feet value >${finalTokens[iFeet]}< is not numeric.`;
        return objLength;
      }
    }
  } else {
    // NON-FRACTIONAL CASE

    if (posFeetSymbol > 1) {
      const iFeet = posFeetSymbol - 2;
      if (!isNaN(finalTokens[iFeet])) {
        txtFeet = finalTokens[iFeet];
      } else {
        objLength.errorFlag = true;
        objLength.errorMsg =
          `In the length specification >${objLength.origString}<` +
          CRLF +
          `The feet value >${finalTokens[iFeet]}< is not numeric.`;
        return objLength;
      }
    }

    if (posInchSymbol > 1) {
      const iInch = posInchSymbol - 2;
      if (!isNaN(finalTokens[iInch])) {
        txtInches = finalTokens[iInch];
      } else {
        objLength.errorFlag = true;
        objLength.errorMsg =
          `In the length specification >${objLength.origString}<` +
          CRLF +
          `The inches value >${finalTokens[iInch]}< is not numeric.`;
        return objLength;
      }
    } else if (
      posFeetSymbol === 0 ||
      (posFeetSymbol > 0 && posFeetSymbol !== finalTokens.length)
    ) {
      const last = finalTokens[finalTokens.length - 1];
      if (!isNaN(last)) {
        txtInches = last;
      } else {
        objLength.errorFlag = true;
        objLength.errorMsg =
          `In the length specification >${objLength.origString}<` +
          CRLF +
          `The inches value >${last}< is not numeric.`;
        return objLength;
      }
    }
  }
  /* Update the objLength with parsing results */
  objLength.numFeet = parseFloat(txtFeet) || 0;
  objLength.numInches = parseFloat(txtInches) || 0;
  objLength.fractionNum = parseFloat(txtNumerator) || 0;
  objLength.fractionDen = parseFloat(txtDenominator) || 0;
  objLength.strFeet = txtFeet;
  objLength.strInches = txtInches;
  objLength.strFractionNum = txtNumerator;
  objLength.strFractionDen = txtDenominator;

  // Normalize the length
  if (!objLength.errorFlag) {
    normalizeLength(objLength);
  }

  return objLength;
}

function formatLength(objLength, specsFormat = '') {
  const tmpLength = structuredClone(objLength);
  /* this gave us problems in the past */
  normalizeLength(tmpLength);

  const defaultFeetSymbol = "'";
  const defaultInchesSymbol = '"';
  let strFeetSymbol = defaultFeetSymbol;
  let strInchesSymbol = defaultInchesSymbol;
  let fractionSpec = '/best';
  let dashFtIn = false;
  let dashInFract = false;

  // Parse specsFormat into tokens
  const rawTokens = specsFormat.trim().toLowerCase().split(/\s+/);
  rawTokens.forEach((token, i) => {
    if (['ft', 'ft.', 'feet', 'foot', 'sq', "'"].includes(token)) {
      strFeetSymbol = token;
    } else if (['in', 'in.', 'inch', 'inches', 'dq', '"'].includes(token)) {
      strInchesSymbol = token;
    } else if (token.startsWith('/')) {
      fractionSpec = token;
    } else if (token === '-') {
      if (i > 0 && rawTokens[i - 1] === strFeetSymbol) dashFtIn = true;
      if (i > 0 && rawTokens[i - 1] === strInchesSymbol) dashInFract = true;
    }
  });

  // Extract fractional part from inches
  /* let amtFraction = tmpLength.numInches - Math.floor(tmpLength.numInches); */
  tmpLength.numInches = Number(tmpLength.numInches); // force numeric
  const amtFraction = tmpLength.numInches - Math.floor(tmpLength.numInches);
  tmpLength.numInches = Math.floor(tmpLength.numInches);

  let finalNumerator = 0;
  let finalDenominator = 0;
  let strFraction = '';

  if (amtFraction > 0 && fractionSpec !== '/0') {
    const result = bestFraction(amtFraction, fractionSpec);
    finalNumerator = result.numerator;
    finalDenominator = result.denominator;
    strFraction = `${finalNumerator}/${finalDenominator}`;
    tmpLength.numInches = Math.floor(tmpLength.numInches);
  }

  const strFeet = tmpLength.numFeet > 0 ? `${tmpLength.numFeet}` : '';
  const strInches =
    tmpLength.numInches > 0 || strFraction !== ''
      ? `${tmpLength.numInches}`
      : '';

  let formatted = '';

  if (strFeet) {
    formatted += strFeet + (strFeetSymbol !== '' ? ` ${strFeetSymbol}` : '');
    if (dashFtIn && (strInches || strFraction)) formatted += ' -';
  }

  if (strInches) {
    formatted += (formatted ? ' ' : '') + strInches;
    if (strInchesSymbol && strFraction === '')
      formatted += ` ${strInchesSymbol}`;
  }

  if (strFraction) {
    formatted +=
      (formatted ? ' ' : '') + (dashInFract ? '- ' : '') + strFraction;
    if (strInchesSymbol) formatted += ` ${strInchesSymbol}`;
  }

  if (tmpLength.isNegative) {
    formatted = '- ' + formatted;
  }

  return formatted.trim();
}

function addLengths(expr1, expr2, formatSpec = '') {
  const obj1 = resolveLengthInput(expr1, 'addLengths (expr1)');
  if (obj1.errorFlag) return obj1;

  const obj2 = resolveLengthInput(expr2, 'addLengths (expr2)');
  if (obj2.errorFlag) return obj2;

  const inches1 = convertToInches(obj1);
  const inches2 = convertToInches(obj2);
  const totalInches = inches1 + inches2;

  const resultObj = new clsLength();

  resultObj.isNegative = totalInches < 0;
  resultObj.numInches = Math.abs(totalInches);

  return formatLength(resultObj, formatSpec);
}

function divideLengths(expr1, expr2, formatSpec = '') {
  const obj1 = resolveLengthInput(expr1, 'divideLengths (expr1)');
  if (obj1.errorFlag) return obj1;

  const obj2 = resolveLengthInput(expr2, 'divideLengths (expr2)');
  if (obj2.errorFlag) return obj2;

  const inches1 = convertToInches(obj1);
  const inches2 = convertToInches(obj2);

  // check for zero divisor
  if (inches2 === 0) {
    throw new Error('division by zero');
  }

  const result = inches1 / inches2;

  return result;
}

function divideLength(input, divisor, formatSpecs) {
  let obj1;
  let returnAsObject = false;

  // Determine input type
  if (typeof input === 'string') {
    const parsed = parseLengthFromText(input);
    if (parsed.errorFlag) return parsed;
    obj1 = parsed;
  } else if (input instanceof HTMLElement && input.value !== undefined) {
    const parsed = parseLengthFromText(input.value);
    if (parsed.errorFlag) return parsed;
    obj1 = parsed;
  } else if (input instanceof clsLength || isLengthLike(input)) {
    obj1 = input;
    returnAsObject = true;
  } else {
    throw new Error(
      'scaleLength: input must be a string, input element, or clsLength'
    );
  }

  // check for zero divisor
  if (divisor === 0) {
    throw new Error('division by zero');
  }

  // Convert to inches and scale
  const inches1 = convertToInches(obj1);
  const totalInches = inches1 / divisor;

  // Use your VBA trick — store totalInches in a new clsLength
  const resultObj = new clsLength();

  resultObj.numInches = Math.abs(totalInches);

  /* had to insert this call to compensate for taking normalizeLength out of formatLength */
  normalizeLength(resultObj);
  if (totalInches < 0) resultObj.isNegative = true;

  // Return raw object or formatted string
  if (returnAsObject) {
    return resultObj;
  } else {
    return formatLength(resultObj, formatSpecs); // normalize happens inside
  }
}

function subtractLengths(expr1, expr2, formatSpec = '') {
  const obj1 = resolveLengthInput(expr1, 'subtractLengths (expr1)');
  if (obj1.errorFlag) return obj1;

  const obj2 = resolveLengthInput(expr2, 'subtractLengths (expr2)');
  if (obj2.errorFlag) return obj2;

  const inches1 = convertToInches(obj1);
  const inches2 = convertToInches(obj2);
  const totalInches = inches1 - inches2;

  const resultObj = new clsLength();

  resultObj.isNegative = totalInches < 0;
  resultObj.numInches = Math.abs(totalInches);

  return formatLength(resultObj, formatSpec);
}

function scaleLength(input, multiplier, formatSpecs) {
  let obj1;
  let returnAsObject = false;

  // Determine input type
  if (typeof input === 'string') {
    const parsed = parseLengthFromText(input);
    if (parsed.errorFlag) return parsed;
    obj1 = parsed;
  } else if (input instanceof HTMLElement && input.value !== undefined) {
    const parsed = parseLengthFromText(input.value);
    if (parsed.errorFlag) return parsed;
    obj1 = parsed;
  } else if (input instanceof clsLength || isLengthLike(input)) {
    obj1 = input;
    returnAsObject = true;
  } else {
    throw new Error(
      'scaleLength: input must be a string, input element, or clsLength'
    );
  }

  // Convert to inches and scale
  const inches1 = convertToInches(obj1);
  const totalInches = inches1 * multiplier;

  // Use your VBA trick — store totalInches in a new clsLength
  const resultObj = new clsLength();

  resultObj.numInches = Math.abs(totalInches);

  /* had to insert this call to compensate for taking normalizeLength out of formatLength */
  normalizeLength(resultObj);
  if (totalInches < 0) resultObj.isNegative = true;

  // Return raw object or formatted string
  if (returnAsObject) {
    return resultObj;
  } else {
    return formatLength(resultObj, formatSpecs); // normalize happens inside
  }
}

function resolveLengthInput(input, callerName = 'length utility') {
  if (input == null) {
    throw new Error(`${callerName}: input is null or undefined`);
  }

  if (typeof input === 'string') {
    const parsed = parseLengthFromText(input);
    if (parsed.errorFlag) return parsed;
    return parsed;
  } else if (input instanceof HTMLElement && input.value !== undefined) {
    const parsed = parseLengthFromText(input.value);
    if (parsed.errorFlag) return parsed;
    return parsed;
  } else if (input instanceof clsLength || isLengthLike(input)) {
    return input;
  } else {
    throw new Error(
      `${callerName}: input must be a string, input element, or clsLength`
    );
  }
}

// HELPER FUNCTIONS

function escapeRegex(text) {
  // Helper to escape special regex characters in user input
  return text.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
}

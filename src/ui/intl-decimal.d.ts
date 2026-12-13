// ES2023 Intl.NumberFormat v3 formats a decimal string exactly, with no conversion to a float
// (supported by every browser the app targets). TypeScript's lib does not declare it yet.
declare namespace Intl {
  interface NumberFormat {
    format(value: `${number}`): string;
  }
}

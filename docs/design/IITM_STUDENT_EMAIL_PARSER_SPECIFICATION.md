# IITM Student Email Parser Specification

**Implementation:** [iitm-identity-parser.ts](file:///i:/saymyname/packages/validation/src/iitm-identity-parser.ts)  
**Parser Version:** `iitm-bs-v1`

---

## 1. Design Rules
- Single shared module exported by `@saymyname/validation` — zero duplication across NestJS API and Next.js Web.
- Runs strictly on an **already normalized and domain-validated** institutional email address.
- Never guesses missing metadata and never fails overall account authentication solely because optional local-part parsing did not match.

## 2. Format Rules (`YYfTSEQUENCE`)
For pattern `/^(\d{2})(f\d)(\d{4,10})$/`:
1. `YY` → two-digit admission year converted to `2000 + YY`, bounded strictly between `MIN_IITM_BS_ADMISSION_YEAR` (`2020`) and `currentUTCYear + 1`. Values outside bounds return `admissionYear: null` with `diagnostic: 'admission_year_out_of_range'`.
2. `fT` → entry-term code looked up in `IITM_ENTRY_TERM_MAP`:
   - `f1` → `January` (`status: 'verified'`, confirmed on example `26f1001842@ds.study.iitm.ac.in`).
   - `f2` → `May` (`status: 'provisional'`, enabled only when `IITM_PARSER_ENABLE_PROVISIONAL_TERMS="true"`).
   - `f3` → `September` (`status: 'provisional'`, enabled only when `IITM_PARSER_ENABLE_PROVISIONAL_TERMS="true"`).
3. `SEQUENCE` → `4..10` digit institutional learner sequence.

## 3. Privacy Protection for Numeric Sequence
- The parser checks digits only to validate format compliance (`hasPrivateNumericSequence: boolean`) and **discards the matched sequence group immediately**.
- It is never stored in `AccountEligibility`, never emitted in DTOs, never logged, and never copied to `displayName`.

# Tests Suite for My Card Studio

This directory contains the test suite for the card and deck management pipeline.

## Overview

The test suite covers critical functionality including:

- Card data loading from URL parameters
- SessionStorage persistence for React Strict Mode compatibility
- LocalStorage vs SessionStorage priority management
- Deck metadata management and synchronization
- Card cloning and editing workflows
- Image URL processing and GCS path handling

## Running Tests

```bash
# Run tests in watch mode (for development)
npm test

# Run tests once (for CI/CD)
npm run test:run

# Run tests with UI dashboard
npm run test:ui

# Run tests with coverage report
npm run test:coverage
```

## Test Files

### `cardDataLoader.test.ts`

Tests for card data loading and persistence logic:

- **URL Parameter Parsing**: Validates encoding/decoding of card data
- **SessionStorage Persistence**: Tests data survival across component remounts
- **React Strict Mode Handling**: Ensures data persists through double-mounting
- **LocalStorage Priority**: Verifies correct data source selection
- **Image URL Processing**: Tests GCS path handling and API prefix addition
- **Edit Mode Metadata**: Validates edit vs clone metadata handling

**Key Scenarios Tested:**

- ✅ Card data survives React Strict Mode remounts
- ✅ Special characters and emojis in card data
- ✅ SessionStorage takes priority over localStorage when loading from URL
- ✅ Image URLs are correctly processed (GCS paths, API URLs, external URLs)
- ✅ Edit mode metadata is preserved/removed appropriately

### `deckMetadata.test.ts`

Tests for deck metadata management:

- **Temporary Deck Metadata**: Tests metadata structure and copying
- **Card Metadata Array**: Validates card addition and updates in decks
- **Edit Mode Context**: Tests edit vs new card workflows
- **Custom Elements**: Verifies element preservation during clone/edit
- **Image Paths**: Tests GCS path construction

**Key Scenarios Tested:**

- ✅ Metadata from temporary deck is copied to saved deck
- ✅ Existing deck metadata is not overwritten by empty temporary data
- ✅ Cards are correctly added/updated in deck's card_metadata array
- ✅ Custom elements are preserved during cloning
- ✅ GCS paths are correctly constructed

## Test Results

```
✓ src/tests/unit/deckMetadata.test.ts (13 tests)
✓ src/tests/unit/cardDataLoader.test.ts (14 tests)

Test Files  2 passed (2)
     Tests  27 passed (27)
```

## Architecture

### Test Setup (`setup.ts`)

- Configures jsdom environment for browser APIs
- Mocks Next.js routing and authentication
- Clears storage between tests
- Provides consistent test environment

### Test Configuration (`vitest.config.ts`)

- Uses Vitest for fast test execution
- React plugin for JSX/TSX support
- Path aliases matching project structure
- Global test utilities

## Writing New Tests

When adding new tests, follow these patterns:

```typescript
import { describe, it, expect, beforeEach } from "vitest";

describe("Feature Name", () => {
  beforeEach(() => {
    // Clean up before each test
    sessionStorage.clear();
    localStorage.clear();
  });

  describe("Specific Functionality", () => {
    it("should do something specific", () => {
      // Arrange
      const input = {/* ... */};

      // Act
      const result = processInput(input);

      // Assert
      expect(result).toBe(expected);
    });
  });
});
```

## Coverage Areas

### Critical Paths Tested ✅

- Card loading from URL (edit/clone flows)
- React Strict Mode compatibility
- SessionStorage persistence
- LocalStorage fallback
- Deck metadata synchronization
- Image URL processing
- Custom elements preservation

### Future Test Additions 📋

- Component integration tests with React Testing Library
- API endpoint tests (POST/PUT card operations)
- File upload and image processing tests
- Chat/AI assistant integration tests
- Performance tests for large decks
- E2E tests with Playwright

## Continuous Integration

Tests are designed to run in CI/CD pipelines:

- No external dependencies required
- Mocked authentication and routing
- Fast execution (< 3 seconds)
- Clear, actionable error messages

## Debugging Tests

For debugging failing tests:

1. **Run specific test file:**

   ```bash
   npm test src/tests/unit/cardDataLoader.test.ts
   ```

2. **Use test UI for interactive debugging:**

   ```bash
   npm run test:ui
   ```

3. **Add `console.log` in tests for inspection**

4. **Use `.only` to focus on one test:**
   ```typescript
   it.only("should test this specific case", () => {
     // ...
   });
   ```

## Best Practices

1. **Isolation**: Each test should be independent
2. **Cleanup**: Always clear storage in `beforeEach`
3. **Descriptive Names**: Test names should clearly describe what they test
4. **AAA Pattern**: Arrange, Act, Assert structure
5. **Edge Cases**: Test both happy path and error scenarios

## Contributing

When adding new features:

1. Write tests first (TDD) or alongside implementation
2. Ensure all tests pass before committing
3. Add tests for edge cases and error handling
4. Update this README if adding new test categories

## Questions?

For questions about the test suite, refer to:

- Vitest documentation: https://vitest.dev
- Testing Library: https://testing-library.com
- Project documentation in main README.md

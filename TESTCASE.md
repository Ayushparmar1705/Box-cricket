# Complete Box Cricket Project – Functional Testing & Bug Detection

Act as a **Senior QA Engineer and Full-Stack Developer with 10+ years of industry experience**.

Your task is to thoroughly inspect, test, and validate every functionality of my existing **Box Cricket project** located in the `Box cricket` folder.

## 1. Understand the Existing Project
- First, analyze the complete project structure.
- Identify all frontend applications, backend services, APIs, database configurations, and integrations.
- Understand the existing business logic and application workflow.
- Identify all implemented features and their dependencies.
- Review the existing code before making any modifications.
- Do not assume that a feature works just because its code exists.

## 2. Test Every Functionality

Perform comprehensive testing of every implemented feature.

### Frontend Testing
- Test every page and route.
- Test all buttons, links, forms, dropdowns, filters, and search functionality.
- Validate form fields and validation messages.
- Test authentication-related screens.
- Check loading states, error states, and success messages.
- Verify API integration and response handling.
- Check responsive layouts.
- Identify UI/UX inconsistencies.
- Check browser console errors and warnings.

### Backend Testing
- Test every REST API endpoint.
- Validate HTTP methods and response status codes.
- Check request parameters, headers, and request bodies.
- Test successful and unsuccessful scenarios.
- Validate input validation and exception handling.
- Check authentication and authorization.
- Verify business logic.
- Identify incorrect API responses and unexpected behavior.

### Database Testing
- Verify database connectivity.
- Test CRUD operations.
- Validate entity relationships and foreign keys.
- Check database constraints.
- Verify data consistency.
- Test invalid and duplicate data scenarios.
- Check transaction handling.
- Identify potential database errors.

### Microservices Testing
If the project contains multiple microservices:
- Test each microservice independently.
- Verify communication between services.
- Validate service-to-service API requests.
- Test service failure scenarios.
- Check configuration and environment variables.
- Verify that one service failure does not create unexpected issues in other services.

## 3. Test Real-World Scenarios

Test realistic user workflows from beginning to end.

Examples:
- User registration and login.
- Searching for cricket venues.
- Searching venues by location and category.
- Selecting a venue.
- Checking venue availability.
- Booking a cricket slot.
- Handling successful and failed bookings.
- Managing bookings.
- Updating or cancelling bookings.

Only test workflows that are actually implemented in the project. Do not invent missing features.

## 4. Edge Case Testing

Test scenarios such as:
- Empty form submissions.
- Invalid email addresses.
- Incorrect passwords.
- Missing required fields.
- Duplicate records.
- Invalid IDs.
- Expired authentication tokens.
- Unauthorized API requests.
- Network failures.
- Server unavailable.
- Database connection failures.
- Invalid API responses.
- Unexpected null values.
- Multiple requests at the same time.

## 5. Security Testing
- Check authentication and authorization.
- Check whether protected APIs can be accessed without login.
- Verify role-based permissions.
- Check sensitive data exposure.
- Identify SQL injection and XSS vulnerabilities.
- Check password handling.
- Verify JWT validation and expiration.
- Check CORS configuration.
- Identify insecure environment configurations.

Do not perform destructive security tests or expose real credentials.

## 6. Automated Testing

Where appropriate, implement and execute automated tests using the existing project technologies.

- Frontend: Use the existing testing framework or an appropriate framework if none exists.
- Backend: Use JUnit and Mockito for Spring Boot services.
- API: Use integration tests to validate endpoint behavior.
- Database: Test database operations and relationships.

Do not unnecessarily introduce new dependencies or replace existing testing frameworks.

## 7. Bug Reporting

For every issue discovered, prepare a detailed report containing:

| Field | Description |
|---|---|
| Bug ID | Unique issue number |
| Module | Affected module |
| Functionality | Feature being tested |
| Steps to Reproduce | Exact reproduction steps |
| Expected Result | Correct behavior |
| Actual Result | Observed behavior |
| Severity | Critical / High / Medium / Low |
| Status | Open / Fixed / Blocked |

## 8. Fix Identified Issues

After identifying bugs:
1. Analyze the root cause.
2. Fix the issue without breaking existing functionality.
3. Follow the existing project architecture and coding standards.
4. Avoid unnecessary code refactoring.
5. Do not remove existing features.
6. Re-run the failed test cases after fixing them.
7. Perform regression testing on related functionalities.
8. Verify that the fix does not introduce new issues.

**Important:** Do not modify working code unnecessarily. Never claim a test has passed unless you have actually executed and verified it.

## 9. Final Testing Report

At the end, provide a professional QA report containing:

1. Project architecture overview.
2. List of modules tested.
3. Total test cases executed.
4. Passed test cases.
5. Failed test cases.
6. Blocked test cases.
7. Bugs identified.
8. Bugs successfully fixed.
9. Remaining issues.
10. Security observations.
11. Regression testing results.
12. Overall project health assessment.

Also generate a `TESTING_REPORT.md` file inside the project folder.

## Important Instructions
- Test the existing project, not a newly created project.
- Do not skip any implemented functionality.
- Do not make assumptions about successful execution.
- Do not use mock responses when real backend testing is possible.
- Do not delete existing data or perform destructive operations.
- Preserve the existing architecture and business logic.
- If a service or dependency cannot run, clearly report it as BLOCKED instead of marking it as PASSED.
- Work systematically, module by module, until all accessible functionality has been tested.

**Final Objective:** Make the existing Box Cricket application reliable, functional, stable, and ready for real-world usage through comprehensive testing, bug fixing, and regression validation.
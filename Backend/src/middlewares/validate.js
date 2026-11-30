import { ApiError } from "../utils/ApiError.js";

export const validate = (schemas) => {
  return (req, res, next) => {
    const validationErrors = [];

    for (const target of ["params", "query", "body"]) {
      const schema = schemas[target];
      if (!schema) continue;

      const result = schema.safeParse(req[target]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          validationErrors.push({
            location: target,
            field: issue.path.join("."),
            message: issue.message,
          });
        }
      } else {
        req[target] = result.data;
      }
    }

    if (validationErrors.length > 0) {
      return next(new ApiError(400, "Validation failed", validationErrors));
    }

    return next();
  };
};

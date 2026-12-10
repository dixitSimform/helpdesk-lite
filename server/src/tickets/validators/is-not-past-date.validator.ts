import { registerDecorator, type ValidationOptions } from 'class-validator';

// Nest – custom validator: class-validator has no "not in the past" rule, so we register our own decorator
// Today still counts as valid: the check compares against the start of today (UTC), not the current second
export function IsNotPastDate(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isNotPastDate',
      target: object.constructor,
      propertyName,
      options: { message: 'Due date cannot be in the past', ...validationOptions },
      validator: {
        validate(value: unknown): boolean {
          if (typeof value !== 'string') {
            return false;
          }
          const date = new Date(value);
          if (Number.isNaN(date.getTime())) {
            return false;
          }
          const startOfToday = new Date();
          startOfToday.setUTCHours(0, 0, 0, 0);
          return date.getTime() >= startOfToday.getTime();
        },
      },
    });
  };
}

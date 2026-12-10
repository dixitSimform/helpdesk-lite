import { registerDecorator, type ValidationOptions } from 'class-validator';

// Nest – cross-field validator: this rule depends on a second property (priority), so it reads it from args.object
// It sits on agentId so the 400 carries fieldErrors.agentId, which the form can show next to the Agent field
export function AgentRequiredForUrgent(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'agentRequiredForUrgent',
      target: object.constructor,
      propertyName,
      options: { message: 'Urgent tickets must be assigned to an agent', ...validationOptions },
      validator: {
        validate(value: unknown, args): boolean {
          const { priority } = (args?.object ?? {}) as { priority?: unknown };
          return priority !== 'urgent' || typeof value === 'number';
        },
      },
    });
  };
}

import { ArgumentMetadata, BadRequestException, Injectable, PipeTransform } from "@nestjs/common";
import { ModuleType } from "@prisma/client";

const ALLOWED = new Set<string>(Object.values(ModuleType));

@Injectable()
export class ParseModulePipe implements PipeTransform<unknown, ModuleType> {
  transform(value: unknown, _metadata: ArgumentMetadata): ModuleType {
    if (typeof value !== "string" || !ALLOWED.has(value)) {
      const allowed = [...ALLOWED].join(", ");
      throw new BadRequestException(
        `INVALID_MODULE: "${String(value)}" is not one of [${allowed}]`
      );
    }
    return value as ModuleType;
  }
}

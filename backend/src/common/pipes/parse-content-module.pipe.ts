import { ArgumentMetadata, BadRequestException, Injectable, PipeTransform } from "@nestjs/common";
import { ModuleType } from "@prisma/client";

// "circle" is a real ModuleType (used for album↔post foreign-key linkage)
// but it isn't a content module — Library/Discover/Detail must reject it.
// Use ParseModulePipe (parse-module.pipe.ts) for routes like
// album/assets/system/:module that legitimately accept "circle".
const CONTENT_ALLOWED = new Set<string>(
  Object.values(ModuleType).filter((v) => v !== "circle")
);

@Injectable()
export class ParseContentModulePipe implements PipeTransform<unknown, ModuleType> {
  transform(value: unknown, _metadata: ArgumentMetadata): ModuleType {
    if (typeof value !== "string") {
      throw new BadRequestException(`INVALID_MODULE: expected string, got ${typeof value}`);
    }
    if (value === "circle") {
      throw new BadRequestException(
        `UNSUPPORTED_MODULE_FOR_DISCOVERY: "circle" is a timeline module, use /circle/posts/* instead`
      );
    }
    if (!CONTENT_ALLOWED.has(value)) {
      const allowed = [...CONTENT_ALLOWED].join(", ");
      throw new BadRequestException(
        `INVALID_MODULE: "${value}" is not one of [${allowed}]`
      );
    }
    return value as ModuleType;
  }
}

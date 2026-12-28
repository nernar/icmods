import { formatBytes } from "~/plugins/shorthands.js";
import { formatMessageSafe } from "~/helpers/i18n.js";

export const fileIsValid = (file, validationOptions) => {
  const { maxSize, alertOnInvalid } = validationOptions;
  if (maxSize !== null && maxSize !== undefined && file.size > maxSize) {
    if (alertOnInvalid) {
      alert(
        formatMessageSafe(
          {
            id: "file.error.too-big",
            defaultMessage: "File {name} is too big! Must be less than {size}",
          },
          { name: file.name, size: formatBytes(maxSize) },
        ),
      );
    }
    return false;
  }

  return true;
};

export const acceptFileFromProjectType = (projectType) => {
  switch (projectType) {
    case "mod":
      return ".zip,.icmod,application/zip";
    case "modpack":
      return ".mrpack,.icmod,.icpack,application/x-innercore-modpack+zip,application/zip";
    default:
      return "*";
  }
};

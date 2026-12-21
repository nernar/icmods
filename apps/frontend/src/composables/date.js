import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import "dayjs/locale/ru";
import "dayjs/locale/en";

dayjs.extend(relativeTime); // eslint-disable-line import/no-named-as-default-member

function resolveDayjsLocale(tag) {
  return String(tag || "").toLowerCase().startsWith("ru") ? "ru" : "en";
}

export const useCurrentDate = () => useState("currentDate", () => Date.now());

export const updateCurrentDate = () => {
  const currentDate = useCurrentDate();

  currentDate.value = Date.now();
};

export const fromNow = (date) => {
  const currentDate = useCurrentDate();
  const vintl = useVIntl();
  return dayjs(date).locale(resolveDayjsLocale(vintl.locale)).from(currentDate.value);
};

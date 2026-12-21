import dayjs from "dayjs";
import "dayjs/locale/ru";
import "dayjs/locale/en";

function resolveDayjsLocale(tag) {
  return String(tag || "").toLowerCase().startsWith("ru") ? "ru" : "en";
}

export default defineNuxtPlugin(() => {
  const vintl = useVIntl();

  const applyLocale = (tag) => {
    dayjs.locale(resolveDayjsLocale(tag));
  };

  applyLocale(vintl.locale);
  watch(() => vintl.locale, applyLocale);

  return {
    provide: {
      dayjs: (...args) => dayjs(...args).locale(resolveDayjsLocale(vintl.locale)),
    },
  };
});

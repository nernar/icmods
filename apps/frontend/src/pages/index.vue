<template>
  <div>
    <div class="landing-hero">
      <IcmodsIcon class="icmods-icon" />
      <h1 class="main-header">
        {{ formatMessage(messages.heroTitlePrefix) }}
        <div class="animate-strong">
          <div class="animate-strong-sizer" aria-hidden="true">
            <strong v-for="(category, idx) in categories" :key="'sizer-' + idx" class="main-header-strong">
              {{ category }}
            </strong>
          </div>
          <div class="animate-strong-track">
            <Transition name="hero-cat">
              <strong :key="activeCategoryIndex" class="main-header-strong">
                {{ categories[activeCategoryIndex] }}
              </strong>
            </Transition>
          </div>
        </div>
      </h1>
      <h2>
        {{ formatMessage(messages.heroSubtitle) }}
      </h2>
      <div class="button-group">
        <ButtonStyled color="brand" size="large">
          <a
            v-if="!auth.user"
            :target="$external()"
            href="https://gitlab.com/zhekasmirnov/horizon-cloud-config/-/raw/master/horizon/app-x64-release.apk?inline=false"
          >
            <DownloadIcon aria-hidden="true" />
            {{ formatMessage(messages.getHorizon) }}
          </a>
          <nuxt-link v-else to="/mods">
            <CompassIcon aria-hidden="true" />
            {{ formatMessage(messages.discoverMods) }}
          </nuxt-link>
        </ButtonStyled>
        <ButtonStyled size="large" type="outlined">
          <nuxt-link v-if="!auth.user" to="/auth/sign-up" rel="noopener nofollow">
            <LogInIcon aria-hidden="true" />
            {{ formatMessage(messages.signUp) }}
          </nuxt-link>
          <nuxt-link v-else to="/dashboard/projects">
            <DashboardIcon aria-hidden="true" />
            {{ formatMessage(messages.goToDashboard) }}
          </nuxt-link>
        </ButtonStyled>
      </div>
    </div>
    <div class="users-section-outer">
      <div class="projects-showcase">
        <div v-for="(row, index) in rows" :key="index" class="row">
          <div v-for="n in 2" :key="n" class="row__content" :class="{ offset: index % 2 }">
            <nuxt-link
              v-for="project in row"
              :key="project.id"
              class="project button-animation"
              :to="`/${project.project_type}/${project.slug ? project.slug : project.id}`"
            >
              <Avatar :src="project.icon_url" :alt="project.title" size="sm" loading="lazy" />
              <div class="project-info">
                <span class="title">
                  {{ project.title }}
                </span>
                <span class="description">
                  {{ project.description }}
                </span>
              </div>
            </nuxt-link>
          </div>
        </div>
      </div>
      <div class="projects-transition" />
      <div class="users-section">
        <div class="section-header" />

        <div class="print-slides">
          <div
            v-for="(slide, index) in slides"
            :key="'print-' + index"
            class="print-slide"
          >
            <div class="print-slide__text">
              <h2 class="main-header">{{ slide.titlePrefix }} <br /><span class="feature">{{ slide.titleHighlight }}</span></h2>
              <p>{{ slide.desc }}</p>
              <div v-if="slide.features" class="slide-features">
                <div
                  v-for="(feature, fIndex) in slide.features"
                  :key="'print-feat-' + fIndex"
                  class="slide-feature"
                >
                  <div class="feature-icon">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.5"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                  </div>
                  <span>{{ feature }}</span>
                </div>
              </div>
            </div>
            <div class="print-slide__image">
              <img :src="slide.img" :alt="`${slide.titlePrefix} ${slide.titleHighlight}`" />
            </div>
          </div>
        </div>
        <div class="reveal-section" ref="sectionRef">
          <div class="sticky-viewport">
            <div class="presentation-container">
              <div class="info-block">
                <div
                  v-for="(slide, index) in slides"
                  :key="'text-' + index"
                  class="text-group"
                  :class="{ active: activeSlideIndex === index }"
                  :style="{ '--slide-row': index + 1 }"
                >
                  <h2 class="main-header">{{ slide.titlePrefix }} <br /><span class="feature">{{ slide.titleHighlight }}</span></h2>
                  <p>{{ slide.desc }}</p>

                  <div class="slide-features" v-if="slide.features">
                    <div
                      class="slide-feature"
                      v-for="(feature, fIndex) in slide.features"
                      :key="'feat-' + fIndex"
                    >
                      <div class="feature-icon">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2.5"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        >
                          <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                      </div>
                      <span>{{ feature }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div class="image-showcase">
                <div
                  v-for="(slide, index) in slides"
                  :key="'img-' + index"
                  class="img-wrapper"
                  :style="{ zIndex: index + 1, clipPath: getClipPath(index), '--slide-row': index + 1 }"
                >
                  <img
                    :src="slide.img"
                    :alt="`${slide.titlePrefix} ${slide.titleHighlight}`"
                    :style="{ transform: getTransform(index) }"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="creator-section">
        <div class="section-header">
          <h2 class="section-tagline">{{ formatMessage(messages.evolvingTitle) }}</h2>
          <p class="section-description">
            {{ formatMessage(messages.evolvingDesc) }}

          </p>
        </div>

        <div class="features-tabs-section">
          <div class="tabs-nav">
            <button :class="{ active: showcaseTab === 'user' }" @click="showcaseTab = 'user'">
              {{ formatMessage(messages.tabPlayers) }}
            </button>
            <button
              :class="{ active: showcaseTab === 'developer', 'developer-tab': true }"
              @click="showcaseTab = 'developer'"
            >
              {{ formatMessage(messages.tabDevelopers) }}
            </button>
          </div>

          <div class="tabs-content">
            <div class="timeline-era">
              <div class="era-aside">
                <div class="era-icon-wrapper gradient-border">
                  <HorizonIcon />
                </div>
                <div class="era-line"></div>
              </div>
              <div class="era-content">
                <div v-if="showcaseTab === 'user'" class="tab-pane">
                  <div class="feature-item">
                    <CalendarIcon /><span>{{ formatMessage(messages.tlHorizonPlayer1) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon /><span>{{ formatMessage(messages.tlHorizonPlayer2) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon /><span>{{ formatMessage(messages.tlHorizonPlayer3) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon /><span>{{ formatMessage(messages.tlHorizonPlayer4) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon /><span>{{ formatMessage(messages.tlHorizonPlayer5) }}</span>
                  </div>
                </div>
                <div v-else class="tab-pane">
                  <div class="feature-item">
                    <CalendarIcon /><span>{{ formatMessage(messages.tlHorizonDev1) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon /><span>{{ formatMessage(messages.tlHorizonDev2) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon /><span>{{ formatMessage(messages.tlHorizonDev3) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon /><span>{{ formatMessage(messages.tlHorizonDev4) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon /><span>
                      <IntlFormatted :message-id="messages.tlHorizonDev5">
                        <template #changelog-link="{ children }">
                          <nuxt-link
                            class="text-link"
                            to="https://docs.inner-core.org/changelog"
                            target="_blank"
                          >
                            <component :is="() => children" />
                          </nuxt-link>
                        </template>
                      </IntlFormatted>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div class="timeline-era">
              <div class="era-aside">
                <div class="era-icon-wrapper gradient-border">
                  <InnerCoreIcon />
                </div>
                <div class="era-line"></div>
              </div>
              <div class="era-content">
                <div v-if="showcaseTab === 'user'" class="tab-pane">
                  <div class="feature-item">
                    <CalendarIcon /><span>{{ formatMessage(messages.tlIcPlayer1) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon /><span>{{ formatMessage(messages.tlIcPlayer2) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon /><span>{{ formatMessage(messages.tlIcPlayer3) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon /><span>{{ formatMessage(messages.tlIcPlayer4) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon /><span>{{ formatMessage(messages.tlIcPlayer5) }}</span>
                  </div>
                </div>
                <div v-else class="tab-pane">
                  <div class="feature-item">
                    <CalendarIcon /><span>{{ formatMessage(messages.tlIcDev1) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon /><span>{{ formatMessage(messages.tlIcDev2) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon /><span>{{ formatMessage(messages.tlIcDev3) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon /><span>{{ formatMessage(messages.tlIcDev4) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon /><span>{{ formatMessage(messages.tlIcDev5) }}</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="timeline-era">
              <div class="era-aside">
                <div class="era-icon-wrapper gradient-border">
                  <CoreEngineIcon />
                </div>
                <div class="era-line"></div>
              </div>

              <div class="era-content">
                <div v-if="showcaseTab === 'user'" class="tab-pane">
                  <div class="feature-item">
                    <CalendarIcon />
                    <span>{{ formatMessage(messages.tlCePlayer1) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon />
                    <span>{{ formatMessage(messages.tlCePlayer2) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon />
                    <span>{{ formatMessage(messages.tlCePlayer3) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon />
                    <span>{{ formatMessage(messages.tlCePlayer4) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon />
                    <span>{{ formatMessage(messages.tlCePlayer5) }}</span>
                  </div>
                </div>

                <div v-else class="tab-pane">
                  <div class="feature-item">
                    <CalendarIcon />
                    <span>{{ formatMessage(messages.tlCeDev1) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon />
                    <span>{{ formatMessage(messages.tlCeDev2) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon />
                    <span>{{ formatMessage(messages.tlCeDev3) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon />
                    <span>{{ formatMessage(messages.tlCeDev4) }}</span>
                  </div>
                  <div class="feature-item">
                    <CalendarIcon />
                    <span>{{ formatMessage(messages.tlCeDev5) }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ButtonStyled } from "@icmods/ui";
import { CompassIcon, DownloadIcon, LogInIcon, DashboardIcon } from "@icmods/assets";
import CalendarIcon from "~/assets/images/utils/calendar.svg?component";
import IcmodsIcon from "~/assets/images/logo.svg?component";
import Avatar from "~/components/ui/Avatar.vue";
import HorizonIcon from "~/assets/images/external/horizon.svg?component";
import InnerCoreIcon from "~/assets/images/external/innercore.svg?component";
import CoreEngineIcon from "~/assets/images/external/coreengine.svg?component";
import ShowcaseScreenshot1 from "~/assets/images/illustrations/icmods-showcase-1.jpg?component";
import ShowcaseScreenshotAlt1 from "~/assets/images/illustrations/icmods-showcase-1-alt.jpg?component";
import ShowcaseScreenshot2 from "~/assets/images/illustrations/icmods-showcase-2.jpg?component";
import ShowcaseScreenshot3 from "~/assets/images/illustrations/icmods-showcase-3.jpg?component";

import { IntlFormatted } from "@vintl/vintl/components";
import { defineMessages, useVIntl } from "@vintl/vintl";
import { homePageProjects } from "~/generated/state.json";

const { formatMessage } = useVIntl();

const messages = defineMessages({
  heroTitlePrefix: { id: "landing.hero.title-prefix", defaultMessage: "Your\u00A0pocket launcher\u00A0with" },
  heroSubtitle: { id: "landing.hero.subtitle", defaultMessage: "Discover, share and just have fun with your favourite modifications and something brand new." },
  getHorizon: { id: "layout.action.get-horizon", defaultMessage: "Get Horizon" },
  discoverMods: { id: "landing.hero.discover-mods", defaultMessage: "Discover mods" },
  signUp: { id: "landing.hero.sign-up", defaultMessage: "Sign up" },
  goToDashboard: { id: "landing.hero.go-to-dashboard", defaultMessage: "Go to dashboard" },
  catExploration: { id: "landing.hero.category.exploration", defaultMessage: "endless exploration" },
  catTech: { id: "landing.hero.category.tech", defaultMessage: "technology modpacks" },
  catMagic: { id: "landing.hero.category.magic", defaultMessage: "mystical rituals" },
  catConstruction: { id: "landing.hero.category.construction", defaultMessage: "construction tools" },
  catMechanics: { id: "landing.hero.category.mechanics", defaultMessage: "gameplay mechanics" },
  catWorlds: { id: "landing.hero.category.worlds", defaultMessage: "breathtaking worlds" },
  evolvingTitle: { id: "landing.timeline.title", defaultMessage: "Evolving through the years" },
  evolvingDesc: { id: "landing.timeline.description", defaultMessage: "Our Horizon launcher and Inner Core engine have been evolving for years, providing players and modders with powerful built-in framework functionality." },
  tabPlayers: { id: "landing.timeline.tab.players", defaultMessage: "For Players" },
  tabDevelopers: { id: "landing.timeline.tab.developers", defaultMessage: "For Developers" },
  slide1TitlePrefix: { id: "landing.slides.modpacks.title-prefix", defaultMessage: "Build or Download" },
  slide1TitleHighlight: { id: "landing.slides.modpacks.title-highlight", defaultMessage: "Modpacks" },
  slide1Desc: { id: "landing.slides.modpacks.description", defaultMessage: "Experience the ultimate freedom in modding. Discover hundreds of community-made modpacks or create your own unique build from scratch." },
  slide1Feat1: { id: "landing.slides.modpacks.feature-1", defaultMessage: "One-click installation via Horizon or files" },
  slide1Feat2: { id: "landing.slides.modpacks.feature-2", defaultMessage: "Isolated environments for each pack" },
  slide1Feat3: { id: "landing.slides.modpacks.feature-3", defaultMessage: "Custom configurations and scripts" },
  slide2TitlePrefix: { id: "landing.slides.multiplayer.title-prefix", defaultMessage: "Play Together in" },
  slide2TitleHighlight: { id: "landing.slides.multiplayer.title-highlight", defaultMessage: "Multiplayer" },
  slide2Desc: { id: "landing.slides.multiplayer.description", defaultMessage: "Share your modded adventures with friends. Enjoy stable and fully synchronized gameplay on dedicated servers or local networks." },
  slide2Feat1: { id: "landing.slides.multiplayer.feature-1", defaultMessage: "High-performance Network API" },
  slide2Feat2: { id: "landing.slides.multiplayer.feature-2", defaultMessage: "Local & Dedicated server support" },
  slide2Feat3: { id: "landing.slides.multiplayer.feature-3", defaultMessage: "Zero desync for custom machines and UIs" },
  slide3TitlePrefix: { id: "landing.slides.support.title-prefix", defaultMessage: "Learn and Get" },
  slide3TitleHighlight: { id: "landing.slides.support.title-highlight", defaultMessage: "Support" },
  slide3Desc: { id: "landing.slides.support.description", defaultMessage: "Master the Inner Core API with our comprehensive documentation and join a vibrant community of developers and players." },
  slide3Feat1: { id: "landing.slides.support.feature-1", defaultMessage: "Extensive API Documentation" },
  slide3Feat2: { id: "landing.slides.support.feature-2", defaultMessage: "Active Community Forums" },
  slide3Feat3: { id: "landing.slides.support.feature-3", defaultMessage: "Open-source examples & guides" },
  tlHorizonPlayer1: { id: "landing.timeline.horizon.player.1", defaultMessage: "Play multiplayer with friends where all mods, complex factories, and inventories are synchronized" },
  tlHorizonPlayer2: { id: "landing.timeline.horizon.player.2", defaultMessage: "Install and switch between dozens of unique modpacks with separate worlds and saves" },
  tlHorizonPlayer3: { id: "landing.timeline.horizon.player.3", defaultMessage: "Heavyweight mods running at the game's core level to alter built-in mechanics" },
  tlHorizonPlayer4: { id: "landing.timeline.horizon.player.4", defaultMessage: "Seamless mod integration with modern vanilla including addons, resource packs and worlds" },
  tlHorizonPlayer5: { id: "landing.timeline.horizon.player.5", defaultMessage: "Massive expansion of capabilities, from custom hand models to flexible animation handling" },
  tlHorizonDev1: { id: "landing.timeline.horizon.dev.1", defaultMessage: "Multiplayer implementation with an extensive synchronization API and dedicated Zote Core servers" },
  tlHorizonDev2: { id: "landing.timeline.horizon.dev.2", defaultMessage: "Integration with the Horizon platform, modpack bundling, and dedicated settings support" },
  tlHorizonDev3: { id: "landing.timeline.horizon.dev.3", defaultMessage: "Support for native C/C++ and Java modifications granting direct access to game engine classes" },
  tlHorizonDev4: { id: "landing.timeline.horizon.dev.4", defaultMessage: "Flexible Data-Driven system to combine mods with addons and resource packs" },
  tlHorizonDev5: { id: "landing.timeline.horizon.dev.5", defaultMessage: "Player management, item models, enchantments creation, and many <changelog-link>other new APIs</changelog-link>" },
  tlIcPlayer1: { id: "landing.timeline.innercore.player.1", defaultMessage: "Built-in mod browser to search, download, and auto-update mods directly inside the game" },
  tlIcPlayer2: { id: "landing.timeline.innercore.player.2", defaultMessage: "Renders and blocks with complex detailed geometry and accurate physics" },
  tlIcPlayer3: { id: "landing.timeline.innercore.player.3", defaultMessage: "Journeys into new dimensions and unexplored biomes with custom structures and mobs" },
  tlIcPlayer4: { id: "landing.timeline.innercore.player.4", defaultMessage: "Colorful visual effects from thick pipe smoke to streams of magic particles" },
  tlIcPlayer5: { id: "landing.timeline.innercore.player.5", defaultMessage: "Highly stable standalone launcher, free from third-party utilities, with custom core developments" },
  tlIcDev1: { id: "landing.timeline.innercore.dev.1", defaultMessage: "Mod browser integration for project publishing, version control, and dependency management" },
  tlIcDev2: { id: "landing.timeline.innercore.dev.2", defaultMessage: "Animation and block models for programmatic polygon shapes and conditional hitboxes" },
  tlIcDev3: { id: "landing.timeline.innercore.dev.3", defaultMessage: "Custom dimension generation with environmental parameter configuration" },
  tlIcDev4: { id: "landing.timeline.innercore.dev.4", defaultMessage: "Creation of custom particle types, controlling their emitters and physical motion vectors" },
  tlIcDev5: { id: "landing.timeline.innercore.dev.5", defaultMessage: "Migrating away from BlockLauncher environment to a stable launcher with own game instance" },
  tlCePlayer1: { id: "landing.timeline.coreengine.player.1", defaultMessage: "Interactive interfaces for electric machines, magic altars, and the player" },
  tlCePlayer2: { id: "landing.timeline.coreengine.player.2", defaultMessage: "Automated factories, wireless energy, and advanced sorting systems" },
  tlCePlayer3: { id: "landing.timeline.coreengine.player.3", defaultMessage: "Unique mobs and bosses with complex behavior and natural spawning" },
  tlCePlayer4: { id: "landing.timeline.coreengine.player.4", defaultMessage: "3D machine models with moving parts and informational holograms" },
  tlCePlayer5: { id: "landing.timeline.coreengine.player.5", defaultMessage: "Full preservation of resources and blocks when updating or replacing mods" },
  tlCeDev1: { id: "landing.timeline.coreengine.dev.1", defaultMessage: "Canvas-based window development featuring multiple elements and window types" },
  tlCeDev2: { id: "landing.timeline.coreengine.dev.2", defaultMessage: "Functional blocks with containers, events, and interactivity" },
  tlCeDev3: { id: "landing.timeline.coreengine.dev.3", defaultMessage: "Entity behavior design through state machines and spawn conditions" },
  tlCeDev4: { id: "landing.timeline.coreengine.dev.4", defaultMessage: "Programmatic modeling of cubes and meshes with UV mapping and animation settings" },
  tlCeDev5: { id: "landing.timeline.coreengine.dev.5", defaultMessage: "Static IDs utilization and advanced mod data saving" },
});

const showcaseTab = ref("user");

const auth = await useAuth();
const categories = computed(() => [
  formatMessage(messages.catExploration),
  formatMessage(messages.catTech),
  formatMessage(messages.catMagic),
  formatMessage(messages.catConstruction),
  formatMessage(messages.catMechanics),
  formatMessage(messages.catWorlds),
]);

const newProjects = homePageProjects.slice(0, 40);
const val = Math.ceil(newProjects.length / 3);
const rows = ref([
  newProjects.slice(0, val),
  newProjects.slice(val, val * 2),
  newProjects.slice(val * 2, val * 3),
]);

const sectionRef = ref(null);
const scrollProgress = ref(0);

const slides = computed(() => [
  {
    titlePrefix: formatMessage(messages.slide1TitlePrefix),
    titleHighlight: formatMessage(messages.slide1TitleHighlight),
    desc: formatMessage(messages.slide1Desc),
    img: [ShowcaseScreenshot1, ShowcaseScreenshotAlt1][Math.floor(Math.random() * 2)],
    features: [
      formatMessage(messages.slide1Feat1),
      formatMessage(messages.slide1Feat2),
      formatMessage(messages.slide1Feat3),
    ],
  },
  {
    titlePrefix: formatMessage(messages.slide2TitlePrefix),
    titleHighlight: formatMessage(messages.slide2TitleHighlight),
    desc: formatMessage(messages.slide2Desc),
    img: ShowcaseScreenshot2,
    features: [
      formatMessage(messages.slide2Feat1),
      formatMessage(messages.slide2Feat2),
      formatMessage(messages.slide2Feat3),
    ],
  },
  {
    titlePrefix: formatMessage(messages.slide3TitlePrefix),
    titleHighlight: formatMessage(messages.slide3TitleHighlight),
    desc: formatMessage(messages.slide3Desc),
    img: ShowcaseScreenshot3,
    features: [
      formatMessage(messages.slide3Feat1),
      formatMessage(messages.slide3Feat2),
      formatMessage(messages.slide3Feat3),
    ],
  },
]);

const activeSlideIndex = computed(() => {
  if (scrollProgress.value < 0.25) return 0;
  if (scrollProgress.value < 0.75) return 1;
  return 2;
});

const getClipPath = (index) => {
  if (index === 0) return "none";

  const step = 1 / (slides.value.length - 1);
  const start = (index - 1) * step;
  const localProgress = Math.min(Math.max((scrollProgress.value - start) / step, 0), 1);

  return `polygon(0 ${100 - localProgress * 100}%, 100% ${100 - localProgress * 100}%, 100% 100%, 0 100%)`;
};

const getTransform = (index) => {
  if (index === 0) return `scale(1.1) translateY(${scrollProgress.value * 30}px)`;

  const step = 1 / (slides.value.length - 1);
  const start = (index - 1) * step;
  const localProgress = Math.min(Math.max((scrollProgress.value - start) / step, 0), 1);

  return `scale(1.1) translateY(${(1 - localProgress) * -30}px)`;
};

const handleScroll = () => {
  if (!sectionRef.value) return;
  const rect = sectionRef.value.getBoundingClientRect();
  const windowHeight = window.innerHeight;
  const scrolled = windowHeight - rect.top;
  const totalScrollable = rect.height;

  let rawProgress = (scrolled - windowHeight) / (totalScrollable - windowHeight);
  scrollProgress.value = Math.max(0, Math.min(1, rawProgress));
};

const activeCategoryIndex = ref(0);
let categoryTimer = null;

onMounted(() => {
  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    categoryTimer = window.setInterval(() => {
      activeCategoryIndex.value = (activeCategoryIndex.value + 1) % categories.value.length;
    }, 2600);
  }
});

onUnmounted(() => {
  window.removeEventListener("scroll", handleScroll);
  if (categoryTimer !== null) {
    window.clearInterval(categoryTimer);
    categoryTimer = null;
  }
});
</script>

<style lang="scss" scoped>
.landing-hero {
  object-fit: contain;
  padding: 6rem 1rem 12rem 1rem;

  display: flex;
  justify-content: center;
  align-items: center;
  text-align: center;
  flex-direction: column;

  .icmods-icon {
    width: 13rem;
    height: 13rem;
    margin-bottom: 2.5rem;
  }

  h2 {
    font-size: 1.25rem;
    line-height: 125%;
    margin: 0 0 1.625rem;
    font-weight: 400;
    line-break: loose;
    color: var(--landing-color-subheading);
    max-width: 50rem;
  }

  .button-group {
    width: fit-content;
    gap: 1.25rem;
    margin: 0 auto 5rem;
    justify-content: center;
  }
  @media screen and (max-width: 640px) {
    padding: 2.5rem 1rem 12rem;

    .icmods-icon {
      width: 9rem;
      height: 9rem;
      margin-bottom: 1.5rem;
    }

    h2 {
      margin-bottom: 1.25rem;
    }

    .button-group {
      margin: 0 auto 3.5rem;
      flex-wrap: wrap;
    }
  }
}

.users-section-outer {
  position: relative;
  background: var(--landing-maze-outer-bg);
  width: 100%;

  &:before {
    content: "";
    position: absolute;
    z-index: 1;
    inset: 0;
    background: linear-gradient(
      180deg,
      var(--landing-transition-gradient-end) 0%,
      var(--landing-transition-gradient-start) 100%
    );
    height: 12.5rem;
    width: 100%;
  }

  .projects-transition {
    position: absolute;
    top: calc(-12.5rem);
    width: 100%;
    height: 12.5rem;
    background: linear-gradient(
      0deg,
      var(--landing-transition-gradient-end) 0%,
      var(--landing-transition-gradient-start) 100%
    );
  }

  .projects-showcase {
    position: absolute;
    z-index: 2;
    top: -11rem;

    .row {
      --gap: 1.5rem;

      width: 100vw;
      gap: var(--gap);
      margin-bottom: var(--gap);

      display: flex;
      overflow: hidden;
      user-select: none;

      &:hover {
        .row__content {
          animation-play-state: paused !important;
        }
      }

      .row__content {
        flex-shrink: 0;
        display: flex;
        min-width: 100%;
        gap: var(--gap);
        animation: scroll 40s linear infinite;

        @media (prefers-reduced-motion) {
          animation-play-state: paused !important;
        }

        @keyframes scroll {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(calc(-100%));
          }
        }

        &.offset {
          animation: scroll-inverse 40s linear infinite;
          transform: translateX(-100%);

          @keyframes scroll-inverse {
            from {
              transform: translateX(calc(-100%));
            }
            to {
              transform: translateX(calc(0%));
            }
          }
        }
      }

      .project {
        position: relative;
        display: flex;

        cursor: pointer;
        padding: 1rem;
        gap: 1rem;
        border-radius: 1rem;
        border: 1px solid var(--landing-border-color);
        transition:
          background 0.5s ease-in-out,
          transform 0.05s ease-in-out;
        // Removed due to lag on mobile :(

        &:hover {
          z-index: -2;
          background: var(--landing-hover-card-gradient);
        }

        img {
          height: 3rem;
        }

        .project-info {
          box-sizing: border-box;
        }

        .title {
          color: var(--landing-color-heading);
          max-width: 13.75rem;
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
          margin: 0;
          font-weight: 600;
          font-size: 1.25rem;
          line-height: 110%;
          display: block;
        }

        .description {
          width: 13.75rem;

          display: -webkit-box;
          -webkit-line-clamp: 2;
          line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;

          font-weight: 500;
          font-size: 0.875rem;
          line-height: 125%;
          margin: 0.25rem 0 0;
        }
      }
    }
  }

  .users-section {
    width: 100%;
    padding-top: 10rem;
    padding-bottom: 5rem;

    background: var(--landing-maze-gradient-bg);
    background-size: cover;
    background-blend-mode: multiply;
  }
}

.creator-section {
  width: 100%;
  background: var(--landing-creator-gradient);
  padding: 2.5rem 0;
}

.gradient-border {
  position: relative;
  border-radius: 1rem;

  &:before {
    content: "";
    position: absolute;
    inset: 0;
    padding: 1px;
    z-index: -1;
    border-radius: 1rem;
    background: var(--landing-border-gradient);

    -webkit-mask:
      linear-gradient(#fff 0 0) content-box,
      linear-gradient(#fff 0 0);
    mask:
      linear-gradient(#fff 0 0) content-box,
      linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
    mask-composite: exclude;
  }
}

.section-header {
  text-align: center;
  margin: 2rem;

  .section-label {
    margin: 1.5rem auto;
    width: fit-content;
    padding: 1rem 1.5rem;
    border-radius: 0.5rem;
    font-weight: 700;
    font-size: 1rem;
    line-height: 125%;

    &.players {
      background: var(--landing-blue-label-bg);
      color: var(--landing-blue-label);
    }
    &.creators {
      background: var(--landing-orange-label-bg);
      color: var(--landing-orange-label);
    }
  }

  .section-tagline,
  .section-description {
    font-weight: 400;
    font-size: 1.25rem;
    line-break: loose;
    line-height: 125%;
    max-width: 50rem;
  }

  .section-tagline {
    margin: 0 auto;
    color: var(--landing-color-heading);
  }

  .section-description {
    margin: 0.375rem auto;
    color: var(--landing-color-subheading);
  }
}

.main-header {
  color: var(--landing-color-heading);
  font-size: 2.25rem;
  font-weight: 600;
  line-height: 1.05;
  margin: 0 0 0.5rem;
}

.landing-hero .main-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.04em;
  margin-bottom: 0.75rem;
}

.main-header-strong {
  font-weight: 600;
  background-color: var(--color-brand);
  background-image: linear-gradient(180deg, #a7d0ff 0%, var(--color-brand) 60%);
  background-size: 100%;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  -moz-text-fill-color: transparent;
  color: transparent;
}

.animate-strong {
  position: relative;
  display: inline-grid;
  align-items: start;
  justify-items: center;
  width: 100%;
  overflow: hidden;
  line-height: 1.12;
  padding-block: 0;

  .animate-strong-sizer {
    grid-area: 1 / 1;
    display: grid;
    visibility: hidden;
    pointer-events: none;
    width: 100%;

    > strong {
      grid-area: 1 / 1;
      text-align: center;
      padding-block: 0.03em;
    }
  }

  .animate-strong-track {
    grid-area: 1 / 1;
    display: grid;
    align-items: start;
    justify-items: center;
    width: 100%;

    > strong {
      grid-area: 1 / 1;
      display: block;
      width: 100%;
      text-align: center;
      padding-block: 0.03em;
    }
  }
}

.hero-cat-enter-active,
.hero-cat-leave-active {
  transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease;
}

.hero-cat-enter-from {
  transform: translateY(65%);
  opacity: 0;
}

.hero-cat-leave-to {
  transform: translateY(-65%);
  opacity: 0;
}

@media screen and (min-width: 560px) {
  .landing-hero {
    h2 {
      font-size: 1.5rem;
    }
  }

  .section-header {
    .section-tagline,
    .section-description {
      font-size: 1.5rem;
    }
  }

  .main-header {
    font-size: 4rem;
  }
}

@media screen and (min-width: 1024px) {
  .landing-hero {
    h2 {
      font-size: 1.625rem;
    }

    margin-top: -5rem;
    padding: 11.25rem 1rem 12rem;
  }

  .section-header {
    .section-tagline,
    .section-description {
      font-size: 1.625rem;
    }
  }

  .main-header {
    font-size: 5.25rem;
  }
}

.features-tabs-section {
  width: 100%;
  max-width: 65rem;
  margin: -2rem auto 0;
  padding: 0.25rem 1rem 4rem;
  display: flex;
  flex-direction: column;
  align-items: center;

  .tabs-nav {
    display: flex;
    gap: 0.75rem;
    margin-bottom: 3rem;
    padding: 0.4rem;

    button {
      padding: 0.5rem 1.25rem;
      border-radius: 0.5rem;
      font-weight: 600;
      font-size: 0.9rem;
      color: var(--landing-color-subheading);
      cursor: pointer;
      transition: all 0.2s ease;

      &.active {
        background: var(--landing-blue-label-bg);
        color: var(--landing-blue-label);
      }
      &.active.developer-tab {
        background: var(--landing-orange-label-bg);
        color: var(--landing-orange-label);
      }
    }
  }

  .timeline-era {
    display: flex;
    gap: 2.5rem;
    width: 100%;
    margin-bottom: 2rem;

    .era-aside {
      display: flex;
      flex-direction: column;
      align-items: center;

      .era-icon-wrapper {
        width: 4.5rem;
        height: 4.5rem;
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--landing-card-bg);
        flex-shrink: 0;

        img,
        svg {
          width: 2.5rem;
          height: 2.5rem;
          image-rendering: pixelated;
        }
      }

      .era-line {
        width: 2px;
        flex-grow: 1;
        background: linear-gradient(180deg, var(--color-brand) 0%, transparent 100%);
        margin-top: 1rem;
        opacity: 0.3;
      }
    }

    .era-content {
      flex-grow: 1;

      .tab-pane {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        animation: fadeIn 0.3s ease-out;

        .feature-item {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 0.625rem 1rem;
          border-left: 3px solid transparent;
          transition: all 0.2s ease;

          svg {
            width: 1.25rem;
            height: 1.25rem;
            flex-shrink: 0;
            color: var(--landing-color-subheading);
            opacity: 0.7;
          }

          span {
            font-weight: 400;
            font-size: 1rem;
            line-height: 1.4;
            color: var(--landing-color-subheading);
          }

          &:hover {
            border-left-color: var(--color-brand);
            background: rgba(255, 255, 255, 0.03);

            svg {
              color: var(--landing-color-heading);
              opacity: 1;
            }
            span {
              color: var(--landing-color-heading);
            }
          }
        }
      }
    }

    &:last-child {
      margin-bottom: 0;
    }
  }
}

@media screen and (max-width: 896px) {
  .users-section .section-header {
    display: none;
  }

  .features-tabs-section {
    .timeline-era {
      gap: 0.75rem;

      .era-content .tab-pane .feature-item {
        gap: 0;
        padding: 0.45rem 0.5rem;

        svg {
          display: none;
        }
      }
    }
  }
}

.reveal-section {
  position: relative;
  width: 100%;
  height: 250vh;

  .sticky-viewport {
    position: sticky;
    top: 0;
    width: 100%;
    height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;

    @media screen and (max-width: 896px) {
      height: 100svh;
      align-items: stretch;
      padding: 1.5rem 0 calc(var(--size-mobile-navbar-height) + 1.5rem);
      box-sizing: border-box;
    }
  }

  .presentation-container {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    max-width: 100rem;
    padding: 0 3rem;
    gap: 5rem;

    @media screen and (max-width: 896px) {
      height: 100%;
      flex-direction: column;
      justify-content: flex-start;
      gap: 1.25rem;
      padding: 0 1.25rem;
    }
  }

  .info-block {
    flex: 1;
    position: relative;
    height: 18rem;
    width: 100%;

    @media screen and (max-width: 896px) {
      flex: none;
      height: auto;
      display: grid;
    }

    .text-group {
      position: absolute;
      top: 50%;
      left: 0;
      width: 100%;
      transform: translateY(-50%) translateX(-30px);
      opacity: 0;
      transition: all 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
      pointer-events: none;

      @media screen and (max-width: 896px) {
        grid-area: 1 / 1;
        position: static;
        transform: translateX(-20px);
      }

      &.active {
        opacity: 1;
        transform: translateY(-50%) translateX(0);
        pointer-events: auto;

        @media screen and (max-width: 896px) {
          transform: translateX(0);
        }
      }

      p {
        font-size: 1.35rem;
        color: var(--landing-color-subheading);
        line-height: 1.5;
        margin: 0;
        max-width: 32rem;

        @media screen and (max-width: 896px) {
          font-size: 1.05rem;
          max-width: 100%;
        }
      }

      .main-header {
        font-size: 3.5rem;
        margin-bottom: 1rem;

        @media screen and (max-width: 896px) {
          font-size: 2.25rem;
          margin-bottom: 0.5rem;
        }

        :deep(.feature) {
          color: var(--color-brand);
        }
      }

      .slide-features {
        margin-top: 2rem;
        display: flex;
        flex-direction: column;
        gap: 0.75rem;

        @media screen and (max-width: 896px) {
          display: none;
        }

        .slide-feature {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 0.875rem 1.25rem;
          background: var(--landing-card-bg);
          border-radius: 0.75rem;
          border-left: 3px solid transparent;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);

          transform: translateX(-20px);
          opacity: 0;
          transition: all 0.3s ease;

          @media screen and (max-width: 896px) {
            padding: 0.625rem 1rem;
            gap: 0.75rem;
          }

          &:hover {
            background: rgba(255, 255, 255, 0.03);
            border-left-color: var(--color-brand);
            transform: translateX(8px) !important;
            transition-delay: 0s !important;

            .feature-icon svg {
              color: var(--landing-color-heading);
            }
          }

          .feature-icon {
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            width: 1.5rem;
            height: 1.5rem;

            svg {
              width: 100%;
              height: 100%;
              color: var(--color-brand);
              transition: color 0.3s ease;
            }
          }

          span {
            font-size: 1.1rem;
            color: var(--landing-color-heading);
            font-weight: 500;
            line-height: 1.3;

            @media screen and (max-width: 896px) {
              font-size: 0.95rem;
            }
          }
        }
      }

      &.active {
        .slide-feature {
          transform: translateX(0);
          opacity: 1;

          &:nth-child(1) {
            transition-delay: 0.2s;
          }
          &:nth-child(2) {
            transition-delay: 0.3s;
          }
          &:nth-child(3) {
            transition-delay: 0.4s;
          }
          &:nth-child(4) {
            transition-delay: 0.5s;
          }
        }
      }
    }
  }

  .image-showcase {
    flex: 1.4;
    position: relative;
    width: 100%;
    height: 45rem;
    border-radius: 2rem;
    overflow: hidden;
    box-shadow: 0 25px 50px rgba(0, 0, 0, 0.25);
    border: 1px solid var(--landing-border-color);

    @media screen and (max-width: 896px) {
      flex: 1 1 0;
      height: auto;
      min-height: 10rem;
      border-radius: 1.25rem;
    }

    .img-wrapper {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        will-change: transform;
      }
    }
  }
}

.print-slides {
  display: none;
}

@media print {
  .reveal-section {
    display: none !important;
  }

  .print-slides {
    display: flex;
    flex-direction: column;
    gap: 2.5rem;
    padding: 2rem 3rem;
    max-width: 82rem;
    margin: 0 auto;
  }

  .print-slide {
    display: grid;
    grid-template-columns: 1fr 1.2fr;
    gap: 2.5rem;
    align-items: center;
    break-inside: avoid;
    page-break-inside: avoid;

    .print-slide__text {
      display: flex;
      flex-direction: column;

      .main-header {
        font-size: 2.5rem;
        line-height: 1.1;
        margin-bottom: 1rem;
        color: var(--landing-color-heading);

        .feature {
          color: var(--color-brand);
          font-weight: 700;
        }
      }

      p {
        font-size: 1.1rem;
        line-height: 1.5;
        color: var(--landing-color-subheading);
        margin: 0 0 1.25rem;
      }

      .slide-features {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;

        .slide-feature {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.65rem 1rem;
          border-radius: 0.875rem;
          background: var(--landing-card-bg);
          border: 1px solid var(--landing-border-color);
          color: var(--landing-color-heading);
          font-weight: 600;
          font-size: 0.95rem;

          .feature-icon {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 1.75rem;
            height: 1.75rem;
            border-radius: 0.5rem;
            color: var(--color-brand);
            flex-shrink: 0;

            svg {
              width: 1rem;
              height: 1rem;
            }
          }
        }
      }
    }

    .print-slide__image {
      border-radius: 1.5rem;
      overflow: hidden;
      aspect-ratio: 4 / 3;
      border: 1px solid var(--landing-border-color);

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
    }
  }
}
</style>

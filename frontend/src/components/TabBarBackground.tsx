import Animated, {
  useAnimatedProps,
  useDerivedValue,
} from 'react-native-reanimated';
import Svg, { Defs, FeDropShadow, Filter, Path } from 'react-native-svg';
import type { SharedValue } from 'react-native-reanimated';
import { theme } from '../theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// The bar's background: one SVG path, a pill whose top edge dips in
// a cradle centred on the disc. The path string is rebuilt in a
// worklet from the disc's x position and the dip depth, so the
// cradle slides with the disc. The shadow is an SVG drop-shadow
// filter, so it follows the dipped shape on every platform; a plain
// View shadow would be a rectangle, and an elevated View would draw
// above its siblings on Android.
function buildBarPath(
  width: number,
  height: number,
  radius: number,
  dipX: number,
  dipDepth: number,
  dipHalf: number,
): string {
  'worklet';
  const left = radius;
  const right = width - radius;
  const dipStart = Math.max(left, dipX - dipHalf);
  const dipEnd = Math.min(right, dipX + dipHalf);
  const leftHalf = dipX - dipStart;
  const rightHalf = dipEnd - dipX;
  const f = (n: number) => n.toFixed(1);
  return (
    `M ${f(left)} 0` +
    ` L ${f(dipStart)} 0` +
    ` C ${f(dipStart + leftHalf * 0.6)} 0 ${f(dipX - leftHalf * 0.6)} ${f(dipDepth)} ${f(dipX)} ${f(dipDepth)}` +
    ` C ${f(dipX + rightHalf * 0.6)} ${f(dipDepth)} ${f(dipEnd - rightHalf * 0.6)} 0 ${f(dipEnd)} 0` +
    ` L ${f(right)} 0` +
    ` A ${f(radius)} ${f(radius)} 0 0 1 ${f(width)} ${f(radius)}` +
    ` L ${f(width)} ${f(height - radius)}` +
    ` A ${f(radius)} ${f(radius)} 0 0 1 ${f(right)} ${f(height)}` +
    ` L ${f(left)} ${f(height)}` +
    ` A ${f(radius)} ${f(radius)} 0 0 1 0 ${f(height - radius)}` +
    ` L 0 ${f(radius)}` +
    ` A ${f(radius)} ${f(radius)} 0 0 1 ${f(left)} 0` +
    ` Z`
  );
}

type TabBarBackgroundProps = {
  discX: SharedValue<number>;
  dipDepth: SharedValue<number>;
  barWidth: number;
};

export default function TabBarBackground({
  discX,
  dipDepth,
  barWidth,
}: TabBarBackgroundProps) {
  const barPath = useDerivedValue(() => {
    if (barWidth === 0) {
      return '';
    }
    return buildBarPath(
      barWidth,
      theme.tabs.barHeight,
      theme.tabs.barRadius,
      discX.value,
      dipDepth.value,
      theme.tabs.dipHalfWidth,
    );
  });

  const animatedPathProps = useAnimatedProps(() => ({
    d: barPath.value,
  }));

  return (
    <Svg
      width={barWidth}
      height={theme.tabs.barHeight}
      style={{ position: 'absolute', top: 0, left: 0 }}
    >
      <Defs>
        <Filter id="barShadow" x="-20%" y="-20%" width="140%" height="140%">
          <FeDropShadow
            dx={0}
            dy={8}
            stdDeviation={10}
            floodColor="#000000"
            floodOpacity={0.25}
          />
        </Filter>
      </Defs>
      <AnimatedPath
        d={barPath.value}
        animatedProps={animatedPathProps}
        fill={theme.tabs.barBackground}
        filter="url(#barShadow)"
      />
    </Svg>
  );
}

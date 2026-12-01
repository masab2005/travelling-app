import { StyleSheet, View } from 'react-native';
import { Defs, G, Path, Pattern, Rect, Svg } from 'react-native-svg';
import { theme } from '../theme';

type TravelWallpaperProps = {
  patternId?: string;
};

export default function TravelWallpaper({
  patternId = 'travel-doodles',
}: TravelWallpaperProps) {
  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no"
      style={StyleSheet.absoluteFill}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern
            id={patternId}
            x="0"
            y="0"
            width="240"
            height="240"
            patternUnits="userSpaceOnUse"
          >
            <G
              fill="none"
              stroke={theme.colors.brand}
              strokeOpacity={0.14}
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Path d="M24 55 42 29 60 55Z M34 42 42 34 50 42" />
              <Path d="M164 51c0-8 6-14 14-14s14 6 14 14c0 11-14 25-14 25s-14-14-14-25Z M174 51a4 4 0 1 0 8 0 4 4 0 1 0-8 0Z" />
              <Path d="m43 157 22 8-20 11 2-9-10-4 6-1Z M52 165l-8 2" />
              <Path d="M166 159 181 151 196 159 193 179 181 188 169 179Z M181 157l4 10-9 5 5-15 10 10-15 1" />
              <Path d="M81 105c16-16 29-16 45 0s29 16 45 0" strokeDasharray="3 7" />
              <Path d="M108 43a12 12 0 1 0 24 0 12 12 0 1 0-24 0Z M120 25v5 M120 56v5 M102 43h5 M133 43h5" />
            </G>
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </Svg>
    </View>
  );
}

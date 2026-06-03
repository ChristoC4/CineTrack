import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { COLORS } from './utils/theme';
import HomeScreen        from './screens/HomeScreen';
import DiaryScreen       from './screens/DiaryScreen';
import WatchlistScreen   from './screens/WatchlistScreen';
import DiscoverScreen    from './screens/DiscoverScreen';
import CompareScreen     from './screens/CompareScreen';
import StatsScreen       from './screens/StatsScreen';
import AddEntryScreen    from './screens/AddEntryScreen';
import EntryDetailScreen from './screens/EntryDetailScreen';

const RootStack = createNativeStackNavigator();
const Tab       = createBottomTabNavigator();

const TABS = [
  { name: 'Home',      component: HomeScreen,      icon: 'home',         iconOff: 'home-outline'          },
  { name: 'Journal',   component: DiaryScreen,     icon: 'journal',      iconOff: 'journal-outline'       },
  { name: 'Discover',  component: DiscoverScreen,  icon: 'compass',      iconOff: 'compass-outline'       },
  { name: 'Watchlist', component: WatchlistScreen, icon: 'bookmark',     iconOff: 'bookmark-outline'      },
  { name: 'Compare',   component: CompareScreen,   icon: 'git-compare',  iconOff: 'git-compare-outline'   },
  { name: 'Insights',  component: StatsScreen,     icon: 'stats-chart',  iconOff: 'stats-chart-outline'   },
];

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => {
        const tab = TABS.find(t => t.name === route.name);
        return {
          headerShown: false,
          tabBarStyle: {
            backgroundColor: COLORS.card,
            borderTopColor: COLORS.border,
            height: 62,
            paddingBottom: 8,
            paddingTop: 6,
          },
          tabBarActiveTintColor: COLORS.gold,
          tabBarInactiveTintColor: COLORS.sub,
          tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? tab.icon : tab.iconOff} size={size} color={color} />
          ),
        };
      }}
    >
      {TABS.map(t => <Tab.Screen key={t.name} name={t.name} component={t.component} />)}
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <NavigationContainer>
        <RootStack.Navigator screenOptions={{ headerShown: false }}>
          <RootStack.Screen name="Tabs" component={MainTabs} />
          <RootStack.Screen name="AddEntry" component={AddEntryScreen}
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <RootStack.Screen name="EntryDetail" component={EntryDetailScreen}
            options={{ animation: 'slide_from_right' }} />
        </RootStack.Navigator>
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}
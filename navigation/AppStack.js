import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Dashboard from "../screens/Dashboard";
import Residents from "../screens/Residents";
import ManageRequest from "../screens/ManageRequest";
import ResidentDetails from "../screens/ResidentDetails";
import RequestDetails from "../screens/RequestDetails";

const Stack = createNativeStackNavigator();

export default function AppStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Dashboard" component={Dashboard} />
      <Stack.Screen name="Residents" component={Residents}/>
      <Stack.Screen name="ResidentDetails" component={ResidentDetails}/>
      <Stack.Screen name="ManageRequest" component = {ManageRequest}/>
      <Stack.Screen name="RequestDetails" component = {RequestDetails}/>
    </Stack.Navigator>
  );
}

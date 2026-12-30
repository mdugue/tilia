// Loaded before the tests (`e2e:only`): the harness looks texts up by key and
// loads Urahn's as soon as it is imported.
import { addTexts } from "@urahn/ui/i18n";

import { texts } from "../src/texts";

addTexts(texts);

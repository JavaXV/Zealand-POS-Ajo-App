
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Picker } from '@react-native-picker/picker';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Button,
  Card,
  Field,
  Message,
  Title,
} from '../components/ui';

import { api } from '../lib/api';
import { colors } from '../lib/theme';


// =====================================================
// FORM OPTIONS
// =====================================================

const BRANCHES = [
  'Yaba',
  'Ajah',
  'Ikeja',
  'Ikorodu',
  'Ebutemeta',
  'Ojuelegba',
  'SangoOta',
];

const PRODUCTS = [
  'Soft Saving Account',
  'Target Account',
  'Support Service Account',
];

const GENDERS = ['Male', 'Female'];

const MARITAL = [
  'Single',
  'Married',
  'Divorced',
  'Widowed',
];


// =====================================================
// EMPTY FORM
// =====================================================

const EMPTY = {
  Surname: '',
  Firstname: '',
  Email: '',
  Gender: '',
  Job: '',
  country: 'Nigeria',

  HomeAddress: '',
  OfficeAddress: '',
  NearestBusStop: '',

  MaritalStatus: '',
  DateOfBirth: '',
  State: '',
  Localgovt: '',

  Branch: '',
  Product: '',
  FieldOfficer: '',

  NextOfKin: '',
  Relationship: '',
  NextOfKinAddress: '',
  NextOfKinPhone: '',

  Password: '',
  Pin: '',
};


// =====================================================
// REGISTER COMPONENT
// =====================================================

export default function Register() {

  const router = useRouter();

  const [f, setF] = useState(EMPTY);

  const [passport, setPassport] = useState(null);

  const [terms, setTerms] = useState(false);

  const [error, setError] = useState('');

  const [busy, setBusy] = useState(false);

  const [created, setCreated] = useState(null);


  // ===================================================
  // POS FIELD OFFICER STATES
  // ===================================================

  const [fieldOfficers, setFieldOfficers] = useState([]);

  const [loadingOfficers, setLoadingOfficers] = useState(false);

  const [officerError, setOfficerError] = useState('');


  // ===================================================
  // UPDATE FORM VALUES
  // ===================================================

  const set = (key) => (value) => {

    setF(previous => ({
      ...previous,
      [key]: value,
    }));

  };


  // ===================================================
  // LOAD FIELD OFFICERS FROM pos_agents
  // ===================================================

  const loadFieldOfficers = async () => {

    setLoadingOfficers(true);

    setOfficerError('');

    try {

      /*
       * This API method must return the records
       * from the pos_agents table.
       *
       * Expected response:
       *
       * {
       *   success: true,
       *   agents: [
       *     { id: 1, name: "Agent Name" }
       *   ]
       * }
       */

      const response = await api.getPosAgents();

      const agents = Array.isArray(response)
        ? response
        : (
            response?.agents ||
            response?.data ||
            []
          );

      if (!Array.isArray(agents)) {
        throw new Error('Invalid POS agents response.');
      }

      // Keep only records with a valid ID and name.
      const validAgents = agents.filter(agent =>
        agent &&
        agent.id !== undefined &&
        agent.id !== null &&
        String(agent.name || '').trim() !== ''
      );

      setFieldOfficers(validAgents);

      if (validAgents.length === 0) {
        setOfficerError('No POS agents are currently available.');
      }

    } catch (e) {

      console.error('Load POS agents error:', e);

      setFieldOfficers([]);

      setOfficerError(
        e.message || 'Unable to load POS agents.'
      );

    } finally {

      setLoadingOfficers(false);

    }

  };


  // ===================================================
  // LOAD POS AGENTS WHEN SCREEN OPENS
  // ===================================================

  useEffect(() => {

    loadFieldOfficers();

  }, []);


  // ===================================================
  // PICK PASSPORT PHOTOGRAPH
  // ===================================================

  const pickPassport = async () => {

    setError('');

    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {

      setError('Please allow access to your photo library.');

      return;

    }

    const res = await ImagePicker.launchImageLibraryAsync({

      mediaTypes: ['images'],

      allowsEditing: true,

      aspect: [1, 1],

      quality: 0.7,

    });

    if (!res.canceled && res.assets?.length) {

      setPassport(res.assets[0]);

    }

  };


  // ===================================================
  // FORM VALIDATION
  // ===================================================

  const validate = () => {

    if (!f.Surname.trim() || !f.Firstname.trim()) {
      return 'Enter surname and first name.';
    }

    if (!f.Gender) {
      return 'Select gender.';
    }

    if (!f.HomeAddress.trim()) {
      return 'Enter home address.';
    }

    if (
      f.DateOfBirth &&
      !/^\d{4}-\d{2}-\d{2}$/.test(f.DateOfBirth)
    ) {
      return 'Date of birth must be YYYY-MM-DD.';
    }

    if (!f.Branch) {
      return 'Select a branch.';
    }

    if (!f.Product) {
      return 'Select a product.';
    }

    if (!f.NextOfKin.trim()) {
      return 'Enter next of kin.';
    }

    if (f.Password.length < 6) {
      return 'Password must be at least 6 characters.';
    }

    if (!/^\d{4}$/.test(f.Pin)) {
      return 'PIN must be exactly 4 digits.';
    }

    if (!passport) {
      return 'Upload a passport photograph.';
    }

    if (!terms) {
      return 'Accept the terms to continue.';
    }

    return '';

  };


  // ===================================================
  // SUBMIT REGISTRATION
  // ===================================================

  const submit = async () => {

    const problem = validate();

    if (problem) {

      setError(problem);

      return;

    }

    setBusy(true);

    setError('');

    try {

      const r = await api.registerAccount(
        {
          ...f,

          // Send selected POS agent name.
          FieldOfficer: f.FieldOfficer,

          Terms: '1',
        },
        passport
      );

      setCreated(r);

    } catch (e) {

      console.error('Registration error:', e);

      setError(e.message || 'Unable to create account.');

    } finally {

      setBusy(false);

    }

  };


  // ===================================================
  // ACCOUNT CREATED SUCCESS SCREEN
  // ===================================================

  if (created) {

    return (

      <SafeAreaView style={s.safe}>

        <ScrollView contentContainerStyle={s.scroll}>

          <Card>

            <Title>Account Created 🎉</Title>

            <Text style={s.line}>
              Name:{' '}
              <Text style={s.bold}>
                {created.fullName}
              </Text>
            </Text>

            <Text style={s.line}>
              Account No:{' '}
              <Text style={s.bold}>
                {created.accountNo}
              </Text>
            </Text>

            <Text style={s.line}>
              Access Code:{' '}
              <Text style={s.bold}>
                {created.accessCode}
              </Text>
            </Text>

            <Text style={s.note}>
              Write down your Access Code now. You need it to log in,
              and it is not shown again.
            </Text>

            <Button
              title="Go to Login"
              onPress={() => router.replace('/login')}
            />

          </Card>

        </ScrollView>

      </SafeAreaView>

    );

  }


  // ===================================================
  // REGISTRATION FORM
  // ===================================================

  return (

    <SafeAreaView style={s.safe}>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : undefined
        }
      >

        <ScrollView
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
        >

          <Card>

            <Title>Create New Account</Title>

            <Message>{error}</Message>


            {/* =======================================
                PASSPORT PHOTOGRAPH
            ======================================= */}

            <Text style={s.section}>
              Passport Photograph
            </Text>

            <Pressable
              onPress={pickPassport}
              style={s.photo}
            >

              {passport ? (

                <Image
                  source={{ uri: passport.uri }}
                  style={s.photoImg}
                />

              ) : (

                <Text style={{ color: colors.text }}>
                  📷 Tap to upload passport
                </Text>

              )}

            </Pressable>


            {/* =======================================
                PERSONAL DETAILS
            ======================================= */}

            <Text style={s.section}>
              Personal Details
            </Text>

            <Field
              autoCapitalize="words"
              placeholder="Surname"
              value={f.Surname}
              onChangeText={set('Surname')}
            />

            <Field
              autoCapitalize="words"
              placeholder="First name"
              value={f.Firstname}
              onChangeText={set('Firstname')}
            />

            <Field
              keyboardType="email-address"
              placeholder="Email"
              value={f.Email}
              onChangeText={set('Email')}
            />

            <Chips
              label="Gender"
              options={GENDERS}
              value={f.Gender}
              onChange={set('Gender')}
            />

            <Chips
              label="Marital status"
              options={MARITAL}
              value={f.MaritalStatus}
              onChange={set('MaritalStatus')}
            />

            <Field
              placeholder="Date of birth (YYYY-MM-DD)"
              maxLength={10}
              keyboardType="numbers-and-punctuation"
              value={f.DateOfBirth}
              onChangeText={set('DateOfBirth')}
            />

            <Field
              autoCapitalize="sentences"
              placeholder="Occupation / Job"
              value={f.Job}
              onChangeText={set('Job')}
            />


            {/* =======================================
                ADDRESS
            ======================================= */}

            <Text style={s.section}>
              Address
            </Text>

            <Field
              autoCapitalize="sentences"
              placeholder="Home address"
              value={f.HomeAddress}
              onChangeText={set('HomeAddress')}
            />

            <Field
              autoCapitalize="sentences"
              placeholder="Office address"
              value={f.OfficeAddress}
              onChangeText={set('OfficeAddress')}
            />

            <Field
              autoCapitalize="words"
              placeholder="Nearest bus stop"
              value={f.NearestBusStop}
              onChangeText={set('NearestBusStop')}
            />

            <Field
              autoCapitalize="words"
              placeholder="State"
              value={f.State}
              onChangeText={set('State')}
            />

            <Field
              autoCapitalize="words"
              placeholder="Local government"
              value={f.Localgovt}
              onChangeText={set('Localgovt')}
            />

            <Field
              autoCapitalize="words"
              placeholder="Country"
              value={f.country}
              onChangeText={set('country')}
            />


            {/* =======================================
                ACCOUNT DETAILS
            ======================================= */}

            <Text style={s.section}>
              Account Details
            </Text>

            <Chips
              label="Branch"
              options={BRANCHES}
              value={f.Branch}
              onChange={set('Branch')}
            />

            <Chips
              label="Product"
              options={PRODUCTS}
              value={f.Product}
              onChange={set('Product')}
            />


            {/* =======================================
                FIELD OFFICER DROPDOWN
                SOURCE: pos_agents TABLE
            ======================================= */}

            <Text style={s.section}>
              Field Officer
            </Text>

            <Text style={s.fieldHint}>
              Select a POS agent responsible for this customer.
            </Text>

            <View style={s.pickerContainer}>

              {loadingOfficers ? (

                <View style={s.loadingBox}>

                  <ActivityIndicator
                    size="small"
                    color={colors.primary}
                  />

                  <Text style={s.loadingText}>
                    Loading POS agents...
                  </Text>

                </View>

              ) : (

                <Picker
                  selectedValue={f.FieldOfficer}
                  onValueChange={set('FieldOfficer')}
                  style={s.picker}
                  dropdownIconColor={colors.text}
                >

                  <Picker.Item
                    label="Select Field Officer"
                    value=""
                  />

                  {fieldOfficers.map(agent => (

                    <Picker.Item
                      key={String(agent.id)}
                      label={agent.name}
                      value={agent.name}
                    />

                  ))}

                </Picker>

              )}

            </View>

            {officerError ? (

              <View style={s.officerError}>

                <Text style={s.officerErrorText}>
                  {officerError}
                </Text>

                <Pressable
                  onPress={loadFieldOfficers}
                  disabled={loadingOfficers}
                  style={s.retryButton}
                >

                  <Text style={s.retryText}>
                    Retry loading agents
                  </Text>

                </Pressable>

              </View>

            ) : null}


            <Field
              secureTextEntry
              placeholder="Password (min 6 characters)"
              value={f.Password}
              onChangeText={set('Password')}
            />

            <Field
              secureTextEntry
              keyboardType="number-pad"
              maxLength={4}
              placeholder="4-digit PIN"
              value={f.Pin}
              onChangeText={set('Pin')}
            />


            {/* =======================================
                NEXT OF KIN
            ======================================= */}

            <Text style={s.section}>
              Next of Kin
            </Text>

            <Field
              autoCapitalize="words"
              placeholder="Next of kin name"
              value={f.NextOfKin}
              onChangeText={set('NextOfKin')}
            />

            <Field
              autoCapitalize="words"
              placeholder="Relationship"
              value={f.Relationship}
              onChangeText={set('Relationship')}
            />

            <Field
              autoCapitalize="sentences"
              placeholder="Next of kin address"
              value={f.NextOfKinAddress}
              onChangeText={set('NextOfKinAddress')}
            />

            <Field
              keyboardType="phone-pad"
              placeholder="Next of kin phone"
              value={f.NextOfKinPhone}
              onChangeText={set('NextOfKinPhone')}
            />


            {/* =======================================
                TERMS AND CONDITIONS
            ======================================= */}

            <Pressable
              onPress={() => setTerms(previous => !previous)}
              style={s.terms}
            >

              <Text style={s.box}>
                {terms ? '☑' : '☐'}
              </Text>

              <Text style={s.termsText}>
                I confirm the details above are correct and accept
                the terms and conditions.
              </Text>

            </Pressable>


            {/* =======================================
                SUBMIT BUTTON
            ======================================= */}

            <Button
              title="Create Account"
              onPress={submit}
              loading={busy}
            />

            <Button
              title="Back to Login"
              color="#6c757d"
              onPress={() => router.back()}
              style={{ marginTop: 10 }}
            />

          </Card>

        </ScrollView>

      </KeyboardAvoidingView>

    </SafeAreaView>

  );

}


// =====================================================
// CHIPS COMPONENT
// =====================================================

function Chips({
  label,
  options,
  value,
  onChange,
}) {

  return (

    <View style={{ marginBottom: 15 }}>

      <Text style={s.chipLabel}>
        {label}
      </Text>

      <View style={s.chipRow}>

        {options.map(option => (

          <Pressable
            key={option}
            onPress={() => onChange(option)}
            style={[
              s.chip,
              value === option && s.chipOn,
            ]}
          >

            <Text
              style={[
                s.chipText,
                value === option && { color: '#fff' },
              ]}
            >
              {option}
            </Text>

          </Pressable>

        ))}

      </View>

    </View>

  );

}


// =====================================================
// STYLES
// =====================================================

const s = StyleSheet.create({

  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },

  scroll: {
    padding: 15,
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
  },

  section: {
    fontWeight: 'bold',
    color: colors.text,
    marginTop: 12,
    marginBottom: 10,
    fontSize: 14,
  },

  line: {
    color: colors.text,
    fontSize: 14,
    marginBottom: 8,
  },

  bold: {
    fontWeight: 'bold',
  },

  note: {
    color: colors.danger,
    fontSize: 12,
    marginVertical: 12,
    textAlign: 'center',
  },

  photo: {
    width: 130,
    height: 130,
    alignSelf: 'center',
    marginBottom: 15,
    borderRadius: 65,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.panel,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  photoImg: {
    width: '100%',
    height: '100%',
  },

  chipLabel: {
    color: colors.text,
    fontSize: 12,
    marginBottom: 6,
  },

  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  chip: {
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
  },

  chipOn: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  chipText: {
    color: colors.text,
    fontSize: 13,
  },

  fieldHint: {
    color: '#718078',
    fontSize: 12,
    marginBottom: 8,
  },

  pickerContainer: {
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 9,
    backgroundColor: '#fff',
    marginBottom: 15,
    overflow: 'hidden',
    minHeight: 52,
    justifyContent: 'center',
  },

  picker: {
    width: '100%',
    height: 52,
    color: colors.text,
  },

  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    gap: 10,
  },

  loadingText: {
    color: colors.text,
    fontSize: 13,
  },

  officerError: {
    padding: 12,
    backgroundColor: '#fff0ee',
    borderRadius: 8,
    marginBottom: 15,
  },

  officerErrorText: {
    color: colors.danger,
    fontSize: 12,
  },

  retryButton: {
    marginTop: 8,
    alignSelf: 'flex-start',
  },

  retryText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: 'bold',
  },

  terms: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 15,
  },

  termsText: {
    color: colors.text,
    flex: 1,
    fontSize: 13,
  },

  box: {
    fontSize: 22,
    color: colors.primary,
  },

});

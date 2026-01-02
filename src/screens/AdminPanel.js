"use client"

import { useState, useEffect } from "react"
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, TextInput } from "react-native"
import { Picker } from "@react-native-picker/picker"
import { Ionicons } from "@expo/vector-icons"
import { COLORS } from "../constants/colors"
import { collection, addDoc, getDocs, deleteDoc, doc, query, where, orderBy } from "firebase/firestore"
import { db } from "../../firebase.config"

const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState("assignments")
  const [users, setUsers] = useState([])
  const [schools, setSchools] = useState([])
  const [assignments, setAssignments] = useState([])
  const [questions, setQuestions] = useState([])
  const [showAssignmentModal, setShowAssignmentModal] = useState(false)
  const [showQuestionModal, setShowQuestionModal] = useState(false)
  const [selectedSchool, setSelectedSchool] = useState(null)
  const [selectedAssignment, setSelectedAssignment] = useState(null)

  const [newAssignment, setNewAssignment] = useState({
    department: "education",
    schoolId: "",
    assignedTo: "",
    deadline: "",
    specialInstructions: "",
    priority: "medium",
  })

  const [questionData, setQuestionData] = useState({
    text: "",
    type: "yesno",
    required: false,
    section: "infrastructure",
    schoolLevel: "primary",
  })

  useEffect(() => {
    fetchUsers()
    fetchSchools()
    fetchAssignments()
    fetchQuestions()
  }, [])

  const fetchUsers = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "users"))
      const usersList = []
      querySnapshot.forEach((doc) => {
        usersList.push({ id: doc.id, ...doc.data() })
      })
      setUsers(usersList.filter((user) => user.department === "education"))
    } catch (error) {
      console.error("Error fetching users:", error)
    }
  }

  const fetchSchools = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "schools"))
      const schoolsList = []
      querySnapshot.forEach((doc) => {
        schoolsList.push({ id: doc.id, ...doc.data() })
      })

      // ✅ Show all schools
      setSchools(schoolsList)
    } catch (error) {
      console.error("Error fetching schools:", error)
    }
  }

  const fetchAssignments = async () => {
    try {
      const q = query(collection(db, "assignments"), orderBy("createdAt", "desc"))
      const querySnapshot = await getDocs(q)
      const assignmentsList = []
      querySnapshot.forEach((doc) => {
        assignmentsList.push({ id: doc.id, ...doc.data() })
      })
      setAssignments(assignmentsList)
    } catch (error) {
      console.error("Error fetching assignments:", error)
    }
  }

  const fetchQuestions = async () => {
    try {
      const q = query(collection(db, "inspection_questions"), where("department", "==", "education"))
      const querySnapshot = await getDocs(q)
      const questionsList = []
      querySnapshot.forEach((doc) => {
        questionsList.push({ id: doc.id, ...doc.data() })
      })
      setQuestions(questionsList)
    } catch (error) {
      console.error("Error fetching questions:", error)
    }
  }

  const createAssignment = async () => {
    if (!newAssignment.schoolId || !newAssignment.assignedTo || !newAssignment.deadline) {
      Alert.alert("Error", "Please fill all required fields")
      return
    }

    try {
      const selectedSchoolData = schools.find((s) => s.id === newAssignment.schoolId)

      const assignmentData = {
        ...newAssignment,
        locationName: selectedSchoolData.name,
        address: selectedSchoolData.address,
        schoolData: selectedSchoolData,
        coordinates: selectedSchoolData.coordinates,
        createdAt: new Date().toISOString(),
        status: "pending",
      }

      await addDoc(collection(db, "assignments"), assignmentData)

      Alert.alert("Success", "Assignment created successfully")
      setShowAssignmentModal(false)
      resetAssignmentData()
      fetchAssignments()
    } catch (error) {
      console.error("Error creating assignment:", error)
      Alert.alert("Error", "Failed to create assignment")
    }
  }

  const addQuestion = async () => {
    if (!questionData.text) {
      Alert.alert("Error", "Please enter question text")
      return
    }

    try {
      await addDoc(collection(db, "inspection_questions"), {
        ...questionData,
        department: "education",
        isDefault: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })

      Alert.alert("Success", "Question added successfully")
      setShowQuestionModal(false)
      resetQuestionData()
      fetchQuestions()
    } catch (error) {
      console.error("Error adding question:", error)
      Alert.alert("Error", "Failed to add question")
    }
  }

  const deleteQuestion = async (questionId) => {
    Alert.alert("Delete Question", "Are you sure you want to delete this question?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteDoc(doc(db, "inspection_questions", questionId))
            Alert.alert("Success", "Question deleted successfully")
            fetchQuestions()
          } catch (error) {
            console.error("Error deleting question:", error)
            Alert.alert("Error", "Failed to delete question")
          }
        },
      },
    ])
  }

  const deleteAssignment = async (assignmentId) => {
    Alert.alert("Delete Assignment", "Are you sure you want to delete this assignment?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteDoc(doc(db, "assignments", assignmentId))
            Alert.alert("Success", "Assignment deleted successfully")
            fetchAssignments() // refresh list
          } catch (error) {
            console.error("Error deleting assignment:", error)
            Alert.alert("Error", "Failed to delete assignment")
          }
        },
      },
    ])
  }

  const resetAssignmentData = () => {
    setNewAssignment({
      department: "education",
      schoolId: "",
      assignedTo: "",
      deadline: "",
      specialInstructions: "",
      priority: "medium",
    })
  }

  const resetQuestionData = () => {
    setQuestionData({
      text: "",
      type: "yesno",
      required: false,
      section: "infrastructure",
      schoolLevel: "primary",
    })
  }

  const renderAssignments = () => (
    <View style={styles.tabContent}>
      <TouchableOpacity style={styles.addButton} onPress={() => setShowAssignmentModal(true)}>
        <Ionicons name="add" size={20} color={COLORS.white} />
        <Text style={styles.addButtonText}>Create New Assignment</Text>
      </TouchableOpacity>

      <ScrollView style={styles.assignmentsList}>
        {assignments.map((assignment) => {
          const assignedUser = users.find((u) => u.uid === assignment.assignedTo)
          const school = schools.find((s) => s.id === assignment.schoolId)

          // Determine the current status
          let currentStatus = assignment.status || "pending"
          let statusColor = COLORS.warning

          if (assignment.finalStatus === "completed" && assignment.ceoReviewed) {
            currentStatus = "completed"
            statusColor = COLORS.success
          } else if (assignment.status === "completed") {
            currentStatus = "under review"
            statusColor = COLORS.secondary
          }

          return (
            <View key={assignment.id} style={styles.assignmentCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.assignmentTitle}>{school?.name || assignment.locationName}</Text>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <TouchableOpacity
                    style={styles.deleteAssignmentButton}
                    onPress={() => deleteAssignment(assignment.id)}
                  >
                    <Ionicons name="trash-outline" size={18} color={COLORS.error} />
                  </TouchableOpacity>
                  <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
                    <Text style={styles.statusText}>{currentStatus.toUpperCase()}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.assignmentDetails}>
                <View style={styles.detailRow}>
                  <Ionicons name="location-outline" size={16} color={COLORS.gray} />
                  <Text style={styles.detailText}>{school?.address || assignment.address}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="person-outline" size={16} color={COLORS.gray} />
                  <Text style={styles.detailText}>Assigned to: {assignedUser?.name || "Unknown"}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="calendar-outline" size={16} color={COLORS.gray} />
                  <Text style={styles.detailText}>Deadline: {new Date(assignment.deadline).toLocaleDateString()}</Text>
                </View>
                {assignment.completedAt && (
                  <View style={styles.detailRow}>
                    <Ionicons name="checkmark-circle-outline" size={16} color={COLORS.success} />
                    <Text style={styles.detailText}>
                      Completed: {new Date(assignment.completedAt).toLocaleDateString()}
                    </Text>
                  </View>
                )}
                {assignment.ceoReviewedAt && (
                  <View style={styles.detailRow}>
                    <Ionicons name="ribbon-outline" size={16} color={COLORS.primary} />
                    <Text style={styles.detailText}>
                      CEO Reviewed: {new Date(assignment.ceoReviewedAt).toLocaleDateString()}
                    </Text>
                  </View>
                )}
                <View style={styles.detailRow}>
                  <Ionicons name="school-outline" size={16} color={COLORS.gray} />
                  <Text style={styles.detailText}>Level: {school?.level || "N/A"}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="people-outline" size={16} color={COLORS.gray} />
                  <Text style={styles.detailText}>Students: {school?.totalStudents || "N/A"}</Text>
                </View>
              </View>

              {assignment.specialInstructions && (
                <View style={styles.instructionsContainer}>
                  <Text style={styles.instructionsLabel}>Special Instructions:</Text>
                  <Text style={styles.instructionsText}>{assignment.specialInstructions}</Text>
                </View>
              )}

              <TouchableOpacity
                style={styles.reviewQuestionsButton}
                onPress={() => {
                  setSelectedAssignment(assignment)
                  setActiveTab("questions")
                }}
              >
                <Ionicons name="help-circle-outline" size={16} color={COLORS.primary} />
                <Text style={styles.reviewQuestionsText}>Review Questions</Text>
              </TouchableOpacity>
            </View>
          )
        })}
      </ScrollView>
    </View>
  )

  const renderQuestions = () => {
    const groupedQuestions = questions.reduce((acc, question) => {
      const key = `${question.schoolLevel}_${question.section}`
      if (!acc[key]) {
        acc[key] = []
      }
      acc[key].push(question)
      return acc
    }, {})

    return (
      <View style={styles.tabContent}>
        <TouchableOpacity style={styles.addButton} onPress={() => setShowQuestionModal(true)}>
          <Ionicons name="add" size={20} color={COLORS.white} />
          <Text style={styles.addButtonText}>Add New Question</Text>
        </TouchableOpacity>

        <ScrollView style={styles.questionsList}>
          {Object.entries(groupedQuestions).map(([key, questionGroup]) => {
            const [level, section] = key.split("_")
            return (
              <View key={key} style={styles.questionGroup}>
                <Text style={styles.questionGroupTitle}>
                  {level.toUpperCase()} - {section.toUpperCase()}
                </Text>
                {questionGroup.map((question) => (
                  <View key={question.id} style={styles.questionCard}>
                    <View style={styles.questionHeader}>
                      <Text style={styles.questionText}>{question.text}</Text>
                      <View style={styles.questionActions}>
                        <TouchableOpacity
                          style={styles.deleteQuestionButton}
                          onPress={() => deleteQuestion(question.id)}
                        >
                          <Ionicons name="trash-outline" size={16} color={COLORS.error} />
                        </TouchableOpacity>
                      </View>
                    </View>
                    <View style={styles.questionMeta}>
                      <Text style={styles.questionType}>Type: {question.type}</Text>
                      <Text style={styles.questionRequired}>{question.required ? "Required" : "Optional"}</Text>
                      {question.isDefault && <Text style={styles.defaultBadge}>DEFAULT</Text>}
                    </View>
                  </View>
                ))}
              </View>
            )
          })}
        </ScrollView>
      </View>
    )
  }

  const renderSchools = () => (
    <View style={styles.tabContent}>
      <ScrollView style={styles.schoolsList}>
        {schools.map((school) => (
          <View key={school.id} style={styles.schoolCard}>
            <View style={styles.schoolHeader}>
              <Text style={styles.schoolName}>{school.name}</Text>
              <View style={[styles.levelBadge, { backgroundColor: COLORS.accent }]}>
                <Text style={styles.levelText}>{school.level.toUpperCase()}</Text>
              </View>
            </View>

            <Text style={styles.schoolAddress}>{school.address}</Text>

            <View style={styles.schoolStats}>
              <View style={styles.statItem}>
                <Ionicons name="people-outline" size={16} color={COLORS.primary} />
                <Text style={styles.statText}>{school.totalStudents} Students</Text>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="person-outline" size={16} color={COLORS.primary} />
                <Text style={styles.statText}>{school.totalTeachers} Teachers</Text>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="business-outline" size={16} color={COLORS.primary} />
                <Text style={styles.statText}>{school.infrastructure.totalClassrooms} Classrooms</Text>
              </View>
            </View>

            <View style={styles.schoolDetails}>
              <Text style={styles.principalName}>Principal: {school.principalName}</Text>
              <Text style={styles.lastInspection}>
                Last Inspection: {new Date(school.lastInspectionDate).toLocaleDateString()}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  )

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Admin Panel</Text>
        <Text style={styles.subtitle}>Education Department Management</Text>
      </View>

      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "assignments" && styles.activeTab]}
          onPress={() => setActiveTab("assignments")}
        >
          <Text style={[styles.tabText, activeTab === "assignments" && styles.activeTabText]}>Assignments</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === "schools" && styles.activeTab]}
          onPress={() => setActiveTab("schools")}
        >
          <Text style={[styles.tabText, activeTab === "schools" && styles.activeTabText]}>Schools</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === "questions" && styles.activeTab]}
          onPress={() => setActiveTab("questions")}
        >
          <Text style={[styles.tabText, activeTab === "questions" && styles.activeTabText]}>Questions</Text>
        </TouchableOpacity>
      </View>

      {activeTab === "assignments" && renderAssignments()}
      {activeTab === "schools" && renderSchools()}
      {activeTab === "questions" && renderQuestions()}

      {/* Assignment Modal */}
      <Modal visible={showAssignmentModal} animationType="slide" transparent={true}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Create New Assignment</Text>

            <ScrollView style={styles.modalBody}>
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Select School *</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={newAssignment.schoolId}
                    onValueChange={(value) => setNewAssignment((prev) => ({ ...prev, schoolId: value }))}
                  >
                    <Picker.Item label="Select School..." value="" />
                    {schools.map((school) => (
                      <Picker.Item key={school.id} label={`${school.name} (${school.level})`} value={school.id} />
                    ))}
                  </Picker>
                </View>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Assign To *</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={newAssignment.assignedTo}
                    onValueChange={(value) => setNewAssignment((prev) => ({ ...prev, assignedTo: value }))}
                  >
                    <Picker.Item label="Select BEO..." value="" />
                    {users
                      .filter((user) => user.role === "beo")
                      .map((user) => (
                        <Picker.Item key={user.id} label={user.name} value={user.uid} />
                      ))}
                  </Picker>
                </View>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Deadline *</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="YYYY-MM-DD"
                  value={newAssignment.deadline}
                  onChangeText={(text) => setNewAssignment((prev) => ({ ...prev, deadline: text }))}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Priority</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={newAssignment.priority}
                    onValueChange={(value) => setNewAssignment((prev) => ({ ...prev, priority: value }))}
                  >
                    <Picker.Item label="Low" value="low" />
                    <Picker.Item label="Medium" value="medium" />
                    <Picker.Item label="High" value="high" />
                  </Picker>
                </View>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Special Instructions</Text>
                <TextInput
                  style={[styles.textInput, styles.textArea]}
                  placeholder="Any special instructions..."
                  value={newAssignment.specialInstructions}
                  onChangeText={(text) => setNewAssignment((prev) => ({ ...prev, specialInstructions: text }))}
                  multiline
                  numberOfLines={3}
                />
              </View>
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setShowAssignmentModal(false)}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.createButton} onPress={createAssignment}>
                <Text style={styles.createButtonText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Question Modal */}
      <Modal visible={showQuestionModal} animationType="slide" transparent={true}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add New Question</Text>

            <ScrollView style={styles.modalBody}>
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Question Text *</Text>
                <TextInput
                  style={[styles.textInput, styles.textArea]}
                  placeholder="Enter question text"
                  value={questionData.text}
                  onChangeText={(text) => setQuestionData((prev) => ({ ...prev, text }))}
                  multiline
                  numberOfLines={2}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>School Level *</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={questionData.schoolLevel}
                    onValueChange={(value) => setQuestionData((prev) => ({ ...prev, schoolLevel: value }))}
                  >
                    <Picker.Item label="Primary" value="primary" />
                    <Picker.Item label="Secondary" value="secondary" />
                    <Picker.Item label="Higher Secondary" value="higher_secondary" />
                  </Picker>
                </View>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Question Type *</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={questionData.type}
                    onValueChange={(value) => setQuestionData((prev) => ({ ...prev, type: value }))}
                  >
                    <Picker.Item label="Yes/No" value="yesno" />
                    <Picker.Item label="Text Input" value="text" />
                    <Picker.Item label="Number" value="number" />
                  </Picker>
                </View>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Section *</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={questionData.section}
                    onValueChange={(value) => setQuestionData((prev) => ({ ...prev, section: value }))}
                  >
                    <Picker.Item label="Infrastructure" value="infrastructure" />
                    <Picker.Item label="Teaching" value="teaching" />
                    <Picker.Item label="Welfare" value="welfare" />
                    <Picker.Item label="Observations" value="observations" />
                  </Picker>
                </View>
              </View>

              <View style={styles.checkboxContainer}>
                <TouchableOpacity
                  style={styles.checkbox}
                  onPress={() => setQuestionData((prev) => ({ ...prev, required: !prev.required }))}
                >
                  <Ionicons
                    name={questionData.required ? "checkbox" : "checkbox-outline"}
                    size={20}
                    color={COLORS.primary}
                  />
                  <Text style={styles.checkboxLabel}>Required Question</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setShowQuestionModal(false)}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.createButton} onPress={addQuestion}>
                <Text style={styles.createButtonText}>Add Question</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.primary,
    padding: 20,
    paddingTop: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: COLORS.white,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.background,
    marginTop: 5,
  },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  tab: {
    flex: 1,
    paddingVertical: 15,
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  activeTab: {
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: 14,
    color: COLORS.gray,
  },
  activeTabText: {
    color: COLORS.primary,
    fontWeight: "bold",
  },
  tabContent: {
    flex: 1,
    padding: 20,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.accent,
    borderRadius: 8,
    padding: 15,
    marginBottom: 20,
    justifyContent: "center",
  },
  addButtonText: {
    color: COLORS.white,
    fontWeight: "bold",
    marginLeft: 8,
  },
  assignmentsList: {
    flex: 1,
  },
  assignmentCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  assignmentTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: COLORS.primary,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 10,
    color: COLORS.white,
    fontWeight: "bold",
  },
  assignmentDetails: {
    marginBottom: 10,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 5,
  },
  detailText: {
    fontSize: 12,
    color: COLORS.gray,
    marginLeft: 8,
    flex: 1,
  },
  instructionsContainer: {
    backgroundColor: COLORS.background,
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  instructionsLabel: {
    fontSize: 12,
    fontWeight: "bold",
    color: COLORS.primary,
    marginBottom: 5,
  },
  instructionsText: {
    fontSize: 12,
    color: COLORS.gray,
  },
  reviewQuestionsButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.background,
    borderRadius: 6,
    padding: 8,
    justifyContent: "center",
  },
  reviewQuestionsText: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: "bold",
    marginLeft: 5,
  },
  schoolsList: {
    flex: 1,
  },
  schoolCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  schoolHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  schoolName: {
    fontSize: 16,
    fontWeight: "bold",
    color: COLORS.primary,
    flex: 1,
  },
  levelBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  levelText: {
    fontSize: 10,
    color: COLORS.white,
    fontWeight: "bold",
  },
  schoolAddress: {
    fontSize: 12,
    color: COLORS.gray,
    marginBottom: 10,
  },
  schoolStats: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  statText: {
    fontSize: 11,
    color: COLORS.gray,
    marginLeft: 4,
  },
  schoolDetails: {
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
    paddingTop: 10,
  },
  principalName: {
    fontSize: 12,
    color: COLORS.black,
    fontWeight: "bold",
  },
  lastInspection: {
    fontSize: 11,
    color: COLORS.gray,
    marginTop: 2,
  },
  questionsList: {
    flex: 1,
  },
  questionGroup: {
    marginBottom: 20,
  },
  questionGroupTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: COLORS.primary,
    marginBottom: 10,
    paddingBottom: 5,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  questionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  questionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  questionText: {
    fontSize: 14,
    color: COLORS.black,
    flex: 1,
  },
  questionActions: {
    flexDirection: "row",
  },
  deleteQuestionButton: {
    padding: 4,
  },
  questionMeta: {
    flexDirection: "row",
    alignItems: "center",
  },
  questionType: {
    fontSize: 11,
    color: COLORS.gray,
    marginRight: 10,
  },
  questionRequired: {
    fontSize: 11,
    color: COLORS.secondary,
    marginRight: 10,
  },
  defaultBadge: {
    fontSize: 9,
    color: COLORS.white,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    maxHeight: "100%",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    width: "90%",
    height: "90%",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: COLORS.primary,
    textAlign: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  modalBody: {
    flex: 1,
    padding: 20,
    height: "100%",
    overflow: "scroll",
  },
  inputContainer: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "bold",
    color: COLORS.primary,
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    height: 80,
    textAlignVertical: "top",
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    borderRadius: 8,
  },
  checkboxContainer: {
    marginTop: 10,
  },
  checkbox: {
    flexDirection: "row",
    alignItems: "center",
  },
  checkboxLabel: {
    fontSize: 14,
    color: COLORS.black,
    marginLeft: 8,
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: COLORS.gray,
    borderRadius: 8,
    padding: 15,
    alignItems: "center",
    marginRight: 10,
  },
  cancelButtonText: {
    color: COLORS.white,
    fontWeight: "bold",
  },
  createButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    padding: 15,
    alignItems: "center",
    marginLeft: 10,
  },
  createButtonText: {
    color: COLORS.white,
    fontWeight: "bold",
  },
  deleteAssignmentButton: {
    padding: 6,
    marginRight: 8,
  },
})

export default AdminPanel

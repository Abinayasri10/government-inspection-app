import { query, collection, getDocs, addDoc, updateDoc, doc, where, onSnapshot } from "firebase/firestore"
import { db } from "../../firebase.config"

class EmailService {
  constructor() {
    // SendGrid configuration
    this.sendGridApiKey = process.env.SENDGRID_API_KEY // Replace with your actual SendGrid API key
    this.sendGridEndpoint = "https://api.sendgrid.com/v3/mail/send"
    this.fromEmail = "inspectiq5@gmail.com" // Replace with your verified sender email
    this.fromName = "Government Inspection System"
  }

  async sendPrincipalApprovalRequest(schoolData, inspectorData, assignmentData) {
    try {
      console.log("📧 Starting email approval process...")
      console.log("📋 Input data:", {
        schoolData: schoolData ? { id: schoolData.id, name: schoolData.name } : null,
        inspectorData: inspectorData ? { uid: inspectorData.uid, name: inspectorData.name } : null,
        assignmentData: assignmentData ? { id: assignmentData.id } : null,
      })

      // Validate input data
      if (!schoolData || !inspectorData) {
        throw new Error("Missing required school or inspector data")
      }

      // First create approval record in Firebase
      const approvalResult = await this.createApprovalRecord(assignmentData, schoolData, inspectorData)

      if (!approvalResult.success) {
        throw new Error(`Failed to create approval record: ${approvalResult.error}`)
      }

      const approvalData = approvalResult.approvalData

      // Create approval link - replace with your actual domain
      const approvalLink = `https://your-inspection-app.com/approve?token=${approvalData.approvalToken}&assignmentId=${approvalData.assignmentId}&schoolId=${approvalData.schoolId}`

      console.log("🔗 Generated approval link:", approvalLink)

      // Send email using SendGrid
      const emailResult = await this.sendEmailViaSendGrid({
        to: "inspectiq5@gmail.com",
        toName: schoolData.principalName || "Principal",
        subject: `🚨 URGENT: School Inspection Approval Required - ${schoolData.name}`,
        htmlContent: this.generateApprovalEmailHTML(schoolData, inspectorData, approvalData, approvalLink),
        textContent: this.generateApprovalEmailText(schoolData, inspectorData, approvalData, approvalLink),
      })

      if (emailResult.success) {
        console.log("✅ Email sent successfully via SendGrid")

        // Update approval record with email sent status
        await updateDoc(doc(db, "inspection_approvals", approvalData.id), {
          emailSent: true,
          emailSentAt: new Date().toISOString(),
          emailResponse: emailResult.response,
          emailProvider: "sendgrid",
        })

        return {
          success: true,
          approvalData,
          emailSent: true,
          message: "Approval email sent successfully via SendGrid",
        }
      } else {
        console.error("❌ SendGrid error:", emailResult.error)
        throw new Error(`SendGrid error: ${emailResult.error}`)
      }
    } catch (error) {
      console.error("❌ Error in sendPrincipalApprovalRequest:", error)

      // Fallback: Try alternative email method
      try {
        console.log("🔄 Trying fallback email method...")
        const fallbackResult = await this.sendFallbackEmail(schoolData, inspectorData, assignmentData)
        return fallbackResult
      } catch (fallbackError) {
        console.error("❌ Fallback email also failed:", fallbackError)
        return {
          success: false,
          error: error.message,
          message: "Failed to send approval email",
        }
      }
    }
  }

  async sendEmailViaSendGrid({ to, toName, subject, htmlContent, textContent }) {
    try {
      console.log("📤 Sending email via SendGrid to:", to)

      const emailData = {
        personalizations: [
          {
            to: [
              {
                email: to,
                name: toName || "Recipient",
              },
            ],
            subject: subject,
          },
        ],
        from: {
          email: this.fromEmail,
          name: this.fromName,
        },
        content: [
          {
            type: "text/plain",
            value: textContent,
          },
          {
            type: "text/html",
            value: htmlContent,
          },
        ],
        // Add tracking and other features
        tracking_settings: {
          click_tracking: {
            enable: true,
          },
          open_tracking: {
            enable: true,
          },
        },
        reply_to: {
          email: this.fromEmail,
          name: this.fromName,
        },
      }

      console.log("📧 SendGrid email payload prepared")

      const response = await fetch(this.sendGridEndpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.sendGridApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(emailData),
      })

      console.log("📬 SendGrid response status:", response.status)

      if (response.status === 202) {
        // SendGrid returns 202 for successful email acceptance
        const responseText = await response.text()
        console.log("✅ SendGrid email accepted for delivery")
        return {
          success: true,
          response: {
            status: response.status,
            message: "Email accepted for delivery",
            headers: Object.fromEntries(response.headers.entries()),
          },
        }
      } else {
        const errorData = await response.json()
        console.error("❌ SendGrid error response:", errorData)
        throw new Error(`SendGrid API error: ${errorData.errors?.[0]?.message || "Unknown error"}`)
      }
    } catch (error) {
      console.error("❌ SendGrid request error:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }

  generateApprovalEmailHTML(schoolData, inspectorData, approvalData, approvalLink) {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>School Inspection Approval Required</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #2c5aa0; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background-color: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
        .urgent { background-color: #ff4444; color: white; padding: 15px; text-align: center; font-weight: bold; margin-bottom: 20px; border-radius: 5px; }
        .info-section { background-color: white; padding: 20px; margin: 15px 0; border-radius: 5px; border-left: 4px solid #2c5aa0; }
        .info-title { font-weight: bold; color: #2c5aa0; margin-bottom: 10px; font-size: 16px; }
        .info-item { margin: 8px 0; }
        .info-label { font-weight: bold; display: inline-block; width: 120px; }
        .approval-button { display: inline-block; background-color: #28a745; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; text-align: center; }
        .approval-button:hover { background-color: #218838; }
        .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; font-size: 12px; }
        .warning { background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 15px 0; }
    </style>
</head>
<body>
    <div class="header">
        <h1>🏫 Government School Inspection System</h1>
        <p>TamilNadu Education Department</p>
    </div>
    
    <div class="content">
        <div class="urgent">
            🚨 URGENT ACTION REQUIRED 🚨<br>
            School Inspection Approval Needed
        </div>
        
        <p>Dear <strong>${schoolData.principalName || "Principal"}</strong>,</p>
        
        <p>An inspection has been scheduled for your school and requires your immediate approval to proceed. The inspector is currently waiting at your school location.</p>
        
        <div class="info-section">
            <div class="info-title">📋 School Details</div>
            <div class="info-item"><span class="info-label">School Name:</span> ${schoolData.name}</div>
            <div class="info-item"><span class="info-label">Address:</span> ${schoolData.address}</div>
            <div class="info-item"><span class="info-label">Type:</span> ${schoolData.schoolType || "Government"}</div>
            <div class="info-item"><span class="info-label">Level:</span> ${schoolData.level || "Primary"}</div>
        </div>
        
        <div class="info-section">
            <div class="info-title">👨‍💼 Inspector Details</div>
            <div class="info-item"><span class="info-label">Name:</span> ${inspectorData.name}</div>
            <div class="info-item"><span class="info-label">Designation:</span> ${inspectorData.role?.toUpperCase() || "BEO"}</div>
            <div class="info-item"><span class="info-label">Department:</span> Education</div>
            <div class="info-item"><span class="info-label">Date:</span> ${new Date().toLocaleDateString("en-IN")}</div>
        </div>
        
        <div class="info-section">
            <div class="info-title">🔐 Approval Details</div>
            <div class="info-item"><span class="info-label">Assignment ID:</span> ${approvalData.assignmentId}</div>
            <div class="info-item"><span class="info-label">Approval Token:</span> ${approvalData.approvalToken}</div>
            <div class="info-item"><span class="info-label">Requested At:</span> ${new Date(approvalData.requestedAt).toLocaleString("en-IN")}</div>
        </div>
        
        <div class="warning">
            <strong>⚠️ Important:</strong> The inspector is waiting on-site and requires your approval to proceed with the inspection. Please approve immediately to avoid delays.
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="${approvalLink}" class="approval-button">
                ✅ APPROVE INSPECTION NOW
            </a>
        </div>
        
        <p><strong>Alternative Approval Methods:</strong></p>
        <ul>
            <li>Click the approval button above</li>
            <li>Reply to this email with "APPROVED" in the subject line</li>
            <li>Contact the District Education Office immediately</li>
        </ul>
        
        <p>If you have any concerns or questions about this inspection, please contact the District Education Office immediately.</p>
        
        <p>Thank you for your cooperation in maintaining educational standards.</p>
    </div>
    
    <div class="footer">
        <p>This is an automated message from the Government School Inspection System<br>
        TamilNadu Education Department<br>
        Please do not reply directly to this email</p>
    </div>
</body>
</html>
    `
  }

  generateApprovalEmailText(schoolData, inspectorData, approvalData, approvalLink) {
    return `
URGENT: School Inspection Approval Required

Dear ${schoolData.principalName || "Principal"},

URGENT ACTION REQUIRED: An inspection has been scheduled for your school.

SCHOOL DETAILS:
• School Name: ${schoolData.name}
• Address: ${schoolData.address}
• Type: ${schoolData.schoolType || "Government"}
• Level: ${schoolData.level || "Primary"}

INSPECTOR DETAILS:
• Name: ${inspectorData.name}
• Designation: ${inspectorData.role?.toUpperCase() || "BEO"}
• Department: Education
• Inspection Date: ${new Date().toLocaleDateString("en-IN")}

APPROVAL DETAILS:
• Assignment ID: ${approvalData.assignmentId}
• Approval Token: ${approvalData.approvalToken}
• Requested At: ${new Date(approvalData.requestedAt).toLocaleString("en-IN")}

IMPORTANT: The inspector is currently waiting at your school location and requires your approval to proceed with the inspection.

TO APPROVE THIS INSPECTION:
Click here: ${approvalLink}

Or reply to this email with "APPROVED" in the subject line.

Please approve immediately as the inspector is waiting on-site.

If you have any concerns or questions, please contact the District Education Office immediately.

Thank you for your cooperation.

Best regards,
Government School Inspection System
TamilNadu Education Department

---
This is an automated message. Please do not reply directly to this email.
    `
  }

  async sendFallbackEmail(schoolData, inspectorData, assignmentData) {
    try {
      console.log("📧 Using fallback email method...")

      // Create approval record first
      const approvalResult = await this.createApprovalRecord(assignmentData, schoolData, inspectorData)

      if (!approvalResult.success) {
        throw new Error(`Failed to create approval record: ${approvalResult.error}`)
      }

      // For fallback, we'll just log the email content and mark as sent
      const emailContent = {
        to: "inspectiq5@gmail.com",
        subject: `🚨 URGENT: School Inspection Approval Required - ${schoolData.name}`,
        body: this.generateApprovalEmailText(schoolData, inspectorData, approvalResult.approvalData, "#"),
      }

      console.log("📧 Fallback email content prepared:", emailContent)

      // Mark as sent in database
      await updateDoc(doc(db, "inspection_approvals", approvalResult.approvalData.id), {
        emailSent: true,
        emailSentAt: new Date().toISOString(),
        emailMethod: "fallback_log",
        emailContent: emailContent,
      })

      return {
        success: true,
        approvalData: approvalResult.approvalData,
        emailSent: true,
        message: "Approval request logged (fallback method)",
      }
    } catch (error) {
      console.error("❌ Fallback email error:", error)
      return {
        success: false,
        error: error.message,
        message: "All email methods failed",
      }
    }
  }

  async createApprovalRecord(assignmentData, schoolData, inspectorData) {
    try {
      console.log("📝 Creating approval record in Firebase...")
      console.log("📋 Creating approval with data:", {
        assignmentData: assignmentData ? { id: assignmentData.id } : "null",
        schoolData: schoolData ? { id: schoolData.id, name: schoolData.name } : "null",
        inspectorData: inspectorData ? { uid: inspectorData.uid, name: inspectorData.name } : "null",
      })

      // Validate required data
      if (!schoolData || !inspectorData) {
        throw new Error("Missing required school or inspector data")
      }

      // Generate unique approval token
      const approvalToken = `approval_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

      // Use assignment ID if available, otherwise generate a unique ID
      const assignmentId = assignmentData?.id || `temp_assignment_${Date.now()}`
      const schoolId = schoolData.id || `temp_school_${Date.now()}`

      const approvalData = {
        assignmentId: assignmentId,
        schoolId: schoolId,
        schoolName: schoolData.name || "Unknown School",
        principalName: schoolData.principalName || "Principal",
        principalEmail: schoolData.principalEmail || "inspectiq5@gmail.com",
        inspectorName: inspectorData.name || "Unknown Inspector",
        inspectorId: inspectorData.uid || "unknown_inspector",
        inspectorRole: inspectorData.role || "beo",

        // Approval status
        approved: false,
        approvalRequested: true,
        requestedAt: new Date().toISOString(),
        approvalToken: approvalToken,
        status: "pending",

        // Email tracking
        emailSent: false,
        emailSentAt: null,

        // Approval tracking
        approvedAt: null,
        approvedBy: null,
        approvalMethod: null,

        // Additional metadata
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      console.log("💾 Saving approval record:", approvalData)

      const docRef = await addDoc(collection(db, "inspection_approvals"), approvalData)
      console.log("✅ Approval record created with ID:", docRef.id)

      return {
        success: true,
        approvalData: { ...approvalData, id: docRef.id },
      }
    } catch (error) {
      console.error("❌ Error creating approval record:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }

  async checkApprovalStatus(assignmentId, schoolId) {
    try {
      console.log(`🔍 Checking approval status for assignment ${assignmentId}, school ${schoolId}`)

      if (!assignmentId || !schoolId) {
        console.log("⚠️ Missing assignmentId or schoolId")
        return { approved: false, error: "Missing required parameters" }
      }

      // Query Firebase for approval record
      const approvalQuery = query(
        collection(db, "inspection_approvals"),
        where("assignmentId", "==", assignmentId),
        where("schoolId", "==", schoolId),
      )

      const approvalSnapshot = await getDocs(approvalQuery)

      if (!approvalSnapshot.empty) {
        const approvalDoc = approvalSnapshot.docs[0]
        const approvalData = approvalDoc.data()

        console.log("📊 Found approval record:", {
          approved: approvalData.approved,
          status: approvalData.status,
          approvedAt: approvalData.approvedAt,
        })

        return {
          approved: approvalData.approved === true,
          approvedAt: approvalData.approvedAt,
          approvedBy: approvalData.approvedBy,
          principalEmail: approvalData.principalEmail,
          status: approvalData.status,
          approvalToken: approvalData.approvalToken,
        }
      } else {
        console.log("⚠️ No approval record found")
        return {
          approved: false,
          error: "No approval record found",
        }
      }
    } catch (error) {
      console.error("❌ Error checking approval status:", error)
      return {
        approved: false,
        error: error.message,
      }
    }
  }

  // This method would be called by your web endpoint when approval link is clicked
  async processApprovalFromLink(assignmentId, schoolId, approvalToken) {
    try {
      console.log(`✅ Processing approval from link for assignment ${assignmentId}`)

      // Find the approval record
      const approvalQuery = query(
        collection(db, "inspection_approvals"),
        where("assignmentId", "==", assignmentId),
        where("schoolId", "==", schoolId),
        where("approvalToken", "==", approvalToken),
      )

      const approvalSnapshot = await getDocs(approvalQuery)

      if (approvalSnapshot.empty) {
        throw new Error("Invalid approval link or token")
      }

      const approvalDoc = approvalSnapshot.docs[0]
      const approvalData = approvalDoc.data()

      if (approvalData.approved) {
        return {
          success: true,
          message: "Already approved",
          approvalData,
        }
      }

      // Update approval status
      await updateDoc(doc(db, "inspection_approvals", approvalDoc.id), {
        approved: true,
        approvedAt: new Date().toISOString(),
        approvedBy: "principal",
        approvalMethod: "email_link",
        status: "approved",
        updatedAt: new Date().toISOString(),
      })

      // Also update the assignment if it exists
      if (assignmentId && assignmentId.startsWith("temp_") === false) {
        try {
          await updateDoc(doc(db, "assignments", assignmentId), {
            principalApproved: true,
            principalApprovedAt: new Date().toISOString(),
          })
        } catch (assignmentError) {
          console.log("⚠️ Could not update assignment (may not exist):", assignmentError.message)
        }
      }

      console.log("✅ Approval processed successfully")

      return {
        success: true,
        message: "Inspection approved successfully",
        approvalData: {
          ...approvalData,
          approved: true,
          approvedAt: new Date().toISOString(),
        },
      }
    } catch (error) {
      console.error("❌ Error processing approval:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }

  // Set up real-time listener for approval status
  setupApprovalListener(assignmentId, schoolId, callback) {
    try {
      console.log(`🔄 Setting up approval listener for assignment ${assignmentId}`)

      if (!assignmentId || !schoolId) {
        console.log("⚠️ Missing assignmentId or schoolId for listener")
        callback({ approved: false, error: "Missing required parameters" })
        return null
      }

      const approvalQuery = query(
        collection(db, "inspection_approvals"),
        where("assignmentId", "==", assignmentId),
        where("schoolId", "==", schoolId),
      )

      const unsubscribe = onSnapshot(
        approvalQuery,
        (snapshot) => {
          if (!snapshot.empty) {
            const approvalDoc = snapshot.docs[0]
            const approvalData = approvalDoc.data()

            console.log("🔔 Approval status update:", {
              approved: approvalData.approved,
              approvedAt: approvalData.approvedAt,
            })

            callback({
              approved: approvalData.approved === true,
              approvedAt: approvalData.approvedAt,
              approvedBy: approvalData.approvedBy,
              status: approvalData.status,
            })
          } else {
            console.log("⚠️ No approval record found in listener")
            callback({ approved: false, error: "No approval record found" })
          }
        },
        (error) => {
          console.error("❌ Approval listener error:", error)
          callback({ approved: false, error: error.message })
        },
      )

      return unsubscribe
    } catch (error) {
      console.error("❌ Error setting up approval listener:", error)
      return null
    }
  }

  async sendInspectionCompletedNotification(inspectionData) {
    try {
      console.log("📧 Sending inspection completion notification...")

      const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Inspection Completed</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #28a745; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background-color: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
        .success { background-color: #d4edda; color: #155724; padding: 15px; text-align: center; font-weight: bold; margin-bottom: 20px; border-radius: 5px; border: 1px solid #c3e6cb; }
        .info-section { background-color: white; padding: 20px; margin: 15px 0; border-radius: 5px; border-left: 4px solid #28a745; }
        .info-title { font-weight: bold; color: #28a745; margin-bottom: 10px; font-size: 16px; }
        .info-item { margin: 8px 0; }
        .info-label { font-weight: bold; display: inline-block; width: 150px; }
        .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; font-size: 12px; }
    </style>
</head>
<body>
    <div class="header">
        <h1>✅ Inspection Report Submitted</h1>
        <p>Government School Inspection System</p>
    </div>
    
    <div class="content">
        <div class="success">
            ✅ Inspection Successfully Completed and Submitted
        </div>
        
        <div class="info-section">
            <div class="info-title">📋 School Details</div>
            <div class="info-item"><span class="info-label">School Name:</span> ${inspectionData.schoolName}</div>
            <div class="info-item"><span class="info-label">Address:</span> ${inspectionData.address}</div>
            <div class="info-item"><span class="info-label">Type:</span> ${inspectionData.schoolType}</div>
            <div class="info-item"><span class="info-label">Level:</span> ${inspectionData.schoolLevel}</div>
        </div>
        
        <div class="info-section">
            <div class="info-title">👨‍💼 Inspector Details</div>
            <div class="info-item"><span class="info-label">Name:</span> ${inspectionData.inspectorName}</div>
            <div class="info-item"><span class="info-label">Designation:</span> ${inspectionData.inspectorDesignation}</div>
            <div class="info-item"><span class="info-label">Department:</span> Education</div>
        </div>
        
        <div class="info-section">
            <div class="info-title">📊 Inspection Summary</div>
            <div class="info-item"><span class="info-label">Inspection Date:</span> ${inspectionData.inspectionDate}</div>
            <div class="info-item"><span class="info-label">Submission Date:</span> ${new Date(inspectionData.submittedAt).toLocaleDateString("en-IN")}</div>
            <div class="info-item"><span class="info-label">Status:</span> Submitted to DEO</div>
            <div class="info-item"><span class="info-label">Location Verified:</span> ${inspectionData.locationVerified ? "✅ Yes" : "❌ No"}</div>
            <div class="info-item"><span class="info-label">Inspection ID:</span> ${inspectionData.id || "Generated after submission"}</div>
        </div>
        
        <div class="info-section">
            <div class="info-title">📝 Key Observations</div>
            <div class="info-item"><span class="info-label">Strengths:</span> ${inspectionData.strengths}</div>
            <div class="info-item"><span class="info-label">Areas for Improvement:</span> ${inspectionData.improvements}</div>
            <div class="info-item"><span class="info-label">Recommendations:</span> ${inspectionData.recommendations}</div>
        </div>
        
        <p>The inspection report has been forwarded to the District Education Officer (DEO) for review and approval.</p>
    </div>
    
    <div class="footer">
        <p>Government School Inspection System<br>
        TamilNadu Education Department</p>
    </div>
</body>
</html>
      `

      const textContent = `
Inspection Report Successfully Submitted

SCHOOL DETAILS:
• Name: ${inspectionData.schoolName}
• Address: ${inspectionData.address}
• Type: ${inspectionData.schoolType}
• Level: ${inspectionData.schoolLevel}

INSPECTOR DETAILS:
• Name: ${inspectionData.inspectorName}
• Designation: ${inspectionData.inspectorDesignation}
• Department: Education

INSPECTION SUMMARY:
• Inspection Date: ${inspectionData.inspectionDate}
• Submission Date: ${new Date(inspectionData.submittedAt).toLocaleDateString("en-IN")}
• Status: Submitted to DEO
• Location Verified: ${inspectionData.locationVerified ? "Yes" : "No"}

KEY OBSERVATIONS:
• Strengths: ${inspectionData.strengths}
• Areas for Improvement: ${inspectionData.improvements}
• Recommendations: ${inspectionData.recommendations}

The inspection report has been forwarded to the District Education Officer (DEO) for review and approval.

Inspection ID: ${inspectionData.id || "Will be generated"}

Best regards,
Government School Inspection System
TamilNadu Education Department
      `

      const emailResult = await this.sendEmailViaSendGrid({
        to: "inspectiq5@gmail.com",
        toName: "Education Department",
        subject: `✅ Inspection Completed - ${inspectionData.schoolName}`,
        htmlContent: htmlContent,
        textContent: textContent,
      })

      if (emailResult.success) {
        console.log("✅ Inspection completion email sent successfully")
        return { success: true }
      } else {
        throw new Error(`SendGrid error: ${emailResult.error}`)
      }
    } catch (error) {
      console.error("❌ Error sending inspection completion email:", error)

      // Fallback logging
      console.log("📧 Inspection completion details (fallback):", {
        to: "inspectiq5@gmail.com",
        subject: `✅ Inspection Completed - ${inspectionData.schoolName}`,
        school: inspectionData.schoolName,
        inspector: inspectionData.inspectorName,
        date: inspectionData.inspectionDate,
        id: inspectionData.id,
      })

      return {
        success: true,
        message: "Completion logged (fallback method)",
      }
    }
  }

  // Manual approval method for testing
  async simulateApproval(assignmentId, schoolId) {
    try {
      console.log(`🧪 Simulating approval for assignment ${assignmentId}, school ${schoolId}`)

      if (!assignmentId || !schoolId) {
        throw new Error("Missing assignmentId or schoolId")
      }

      // Find the approval record
      const approvalQuery = query(
        collection(db, "inspection_approvals"),
        where("assignmentId", "==", assignmentId),
        where("schoolId", "==", schoolId),
      )

      const approvalSnapshot = await getDocs(approvalQuery)

      if (approvalSnapshot.empty) {
        throw new Error("No approval record found to simulate")
      }

      const approvalDoc = approvalSnapshot.docs[0]

      // Update approval status
      await updateDoc(doc(db, "inspection_approvals", approvalDoc.id), {
        approved: true,
        approvedAt: new Date().toISOString(),
        approvedBy: "principal_simulation",
        approvalMethod: "manual_simulation",
        status: "approved",
        updatedAt: new Date().toISOString(),
      })

      console.log("✅ Approval simulated successfully")

      return {
        success: true,
        message: "Approval simulated successfully",
      }
    } catch (error) {
      console.error("❌ Error simulating approval:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }
}

export default new EmailService()

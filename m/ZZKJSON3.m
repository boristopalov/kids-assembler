ZZKJSON3 ;KIDS ASSEMBLER - Routines, Kernel files and the build list ;12/22/2026
 ;;1.0;KIDS ASSEMBLER;;Dec 22, 2026
 Q
COMP(TYPE,NAME) ;add a line to the build list, return where its details go
 N I S I=$G(@TMP@("C"))+1,@TMP@("C")=I,@TMP@("C",I)=TYPE,@TMP@("C",I,1)=NAME,@TMP@("CB",TYPE,$E(NAME,1,200))=I
 Q $NA(@TMP@("C",I,2))
ACT(X) Q $P("send^delete^link^merge^attach^disable",U,X+1)
TYPE(F) ;name of a Kernel file, as the assembler knows it
 N I,X
 F I=1:1 S X=$P($T(TYPES+I),";;",2,9) Q:X=""  Q:$P(X,";")=F
 Q $S(X]"":$P(X,";",2),1:"FILE "_F_" ENTRY")
RTN ;routines
 N C,FN,L,N,R,T,X,Z
 S R="" F  S R=$O(@GR@("RTN",R)) Q:R=""!ERR  D
 . S Z=$G(@GR@("RTN",R)),T=$$COMP("ROUTINE",R)
 . S:+Z @T@("action")=$$ACT(+Z)
 . I $P(Z,U,2)]"" S @T@("n")=+$P(Z,U,2)
 . E  S @T@("hook")="true"
 . S:$P(Z,U,4)]"" @T@("before")=$P(Z,U,4)
 . Q:'$D(@GR@("RTN",R,1))
 . S X=$G(@GR@("RTN",R,2,0)) I '($L(X,";")=7&($P(X,";",7)=BNUM)) S @T@("keepLine2")="true"
 . E  S X=$P(X,";",1,6)
 . S FN=$S($E(R)="%":"_"_$E(R,2,99),1:R)_".m" Q:'$$OPEN^ZZKJSON1(FN)
 . F L=1:1:$O(@GR@("RTN",R,""),-1) W $S(L=2:X,1:$G(@GR@("RTN",R,L,0))),!
 . D CLOSE^ZZKJSON1
 Q
KRN ;entries of Kernel files
 N A,F,FL,I,N,NAME,NMV,T,TYPE,Z
 S F=0 F  S F=$O(@GR@("KRN",F)) Q:'F!ERR  S TYPE=$$TYPE(F),I=0 F  S I=$O(@GR@("KRN",F,I)) Q:'I!ERR  D
 . S FL=$G(@GR@("KRN",F,I,-1)),Z=$G(@GR@("KRN",F,I,0)),N=$P(FL,U,2),A=+FL
 . S NMV=$S(N:$G(@GR@("BLD",BN,"KRN",F,"NM",N,0)),1:"")
 . S NAME=$S(NMV]"":$P(NMV,U),F=8989.5:$P(Z,U,2)_$S($P(Z,U,3)]""&($P(Z,U,3)'=1):" ["_$P(Z,U,3)_"]",1:""),1:$P(Z,U))
 . I $D(@TMP@("CB",TYPE,$E(NAME,1,200))) S Z=NAME F A=2:1 S NAME=Z_" #"_A Q:'$D(@TMP@("CB",TYPE,$E(NAME,1,200)))
 . S Z=$G(@GR@("KRN",F,I,0)),A=+FL,T=$$COMP(TYPE,NAME)
 . S:A @T@("action")=$$ACT(A) S:N @T@("n")=+N S:FL="" @T@("child")="true" S @T@("ien")=I
 . S:$P(NMV,U,2)]"" @T@("file")=$P(NMV,U,2)
 . I A=1!(A>3) S:Z'=$P(NMV,U) @T@("zero")=Z Q
 . Q:'$$OPEN^ZZKJSON1($$FNAME^ZZKJSON1(TYPE,NAME))
 . D ENT^ZZKJSON1($NA(@GR@("KRN",F,I)),F,TYPE,NAME),CLOSE^ZZKJSON1
 Q
LIST ;the build list, from which the assembler can rebuild the distribution
 N A,B,CT,I,K,LV,N,NAME,S,T,V,X,Z
 S B=$NA(@GR@("BLD",BN)),Z=$G(@B@(0)),NAME=$P(Z,U)
 Q:'$$OPEN^ZZKJSON1($$FNAME^ZZKJSON1("BUILD",NAME))
 D OB^ZZKJSON1(""),V^ZZKJSON1("name",NAME),V^ZZKJSON1("package",$P(Z,U,2)),N^ZZKJSON1("type",+$P(Z,U,3))
 D V^ZZKJSON1("date",$P(Z,U,4)),V^ZZKJSON1("track",$P(Z,U,5)),V^ZZKJSON1("buildNumber",$G(@B@(6.3)))
 I Z'=(NAME_U_$P(Z,U,2)_U_+$P(Z,U,3)_U_$P(Z,U,4)_U_$P(Z,U,5)) D V^ZZKJSON1("zero",Z)
 S N=0 F I=0:0 S I=$O(@B@(1,I)) Q:'I  S N=I
 D OA^ZZKJSON1("description") F I=1:1:N D V^ZZKJSON1("",$G(@B@(1,I,0)))
 D CA^ZZKJSON1
 I $D(@B@(1,0))#2,@B@(1,0)'=("^^"_N_U_N_U_$P(Z,U,4)_U) D V^ZZKJSON1("descriptionHeader",@B@(1,0))
 F X="PRE^envCheck","INI^preInstall","INIT^postInstall" S I=$P(X,U),A(I)=$S($G(@GR@(I))]"":@GR@(I),1:$G(@B@(I))) D V^ZZKJSON1($P(X,U,2),A(I))
 S CT=0 F X="PRE","INI","INIT" I $G(@B@(X))'=$G(@GR@(X)) D OB^ZZKJSON1("extra"):'CT D  S CT=1
 . I $D(@B@(X))#2 D V^ZZKJSON1(X_" in build",@B@(X)) Q
 . D N^ZZKJSON1(X_" in build","null")
 D:CT CB^ZZKJSON1
 D OA^ZZKJSON1("requiredBuilds") F I=0:0 S I=$O(@B@("REQB",I)) Q:'I  S X=$G(@B@("REQB",I,0)) D OB^ZZKJSON1(""),V^ZZKJSON1("name",$P(X,U)),V^ZZKJSON1("ifMissing",$P("warn^abort^abort-keep",U,$P(X,U,2)+1)),CB^ZZKJSON1
 D CA^ZZKJSON1
 ; listed in the build but not carried by the transport global
 S K=0 F  S K=$O(@B@("KRN",K)) Q:'K  K N S I=0 D
 . F A=1:1:+$G(@TMP@("C")) I @TMP@("C",A)=$$TYPE(K) S X=$G(@TMP@("C",A,2,"n")) S:X N(X)=1
 . F  S I=$O(@B@("KRN",K,"NM",I)) Q:'I  I '$D(N(I)) S X=$G(@B@("KRN",K,"NM",I,0)) D
 . . S T=$$COMP($$TYPE(K),$P(X,U)),@T@("n")=I,@T@("action")=$$ACT(+$P(X,U,3)),@T@("listedOnly")="true" S:$P(X,U,2)]"" @T@("file")=$P(X,U,2)
 D OA^ZZKJSON1("components") F I=1:1:+$G(@TMP@("C")) S T=$NA(@TMP@("C",I,2)) D OB^ZZKJSON1("") D  D CB^ZZKJSON1
 . D V^ZZKJSON1("type",@TMP@("C",I)),V^ZZKJSON1("name",@TMP@("C",I,1))
 . S K="" F  S K=$O(@T@(K)) Q:K=""  D:"^n^hook^child^keepLine2^listedOnly^"[(U_K_U) N^ZZKJSON1(K,@T@(K)) D:"^n^hook^child^keepLine2^listedOnly^"'[(U_K_U) V^ZZKJSON1(K,@T@(K))
 D CA^ZZKJSON1
 S I=$O(@GR@("PKG",0)) I I D V^ZZKJSON1("packageIen",I),OB^ZZKJSON1("packageNodes"),SUB($NA(@GR@("PKG",I)),""),CB^ZZKJSON1
 D V^ZZKJSON1("version",$G(@GR@("VER")))
 I '($D(@GR@("MBREQ"))#2) D N^ZZKJSON1("requiredInMultiBuild","null")
 E  I @GR@("MBREQ")'=0 D V^ZZKJSON1("requiredInMultiBuild",@GR@("MBREQ"))
 D ORD,QUES,KFILES,LEFT
 D V^ZZKJSON1("ien",BN),CB^ZZKJSON1,CLOSE^ZZKJSON1
 Q
SUB(R,P) ;every node below root R as key:value, keys starting with P
 N I,L,Q,X
 S L=$QL(R),Q=R F  S Q=$Q(@Q) Q:Q=""  Q:$NA(@Q,L)'=R  D
 . S X="" F I=L+1:1:$QL(Q) S X=X_","_$$SB^ZZKJSON1($QS(Q,I))
 . D V^ZZKJSON1(P_$E(X,$S(P="":2,1:1),$L(X)),@Q)
 Q
ORD ;install order of each type, as sent
 N CT,F,I
 S CT=0,I="" F  S I=$O(@GR@("ORD",I)) Q:I=""  S F=0 F  S F=$O(@GR@("ORD",I,F)) Q:'F  D OB^ZZKJSON1("installOrder"):'CT,V^ZZKJSON1(F,$G(@GR@("ORD",I,F))) S CT=1
 D:CT CB^ZZKJSON1
 Q
QUES ;install questions, only where they differ from Kernel's standard ones
 N CT,H,I,K,N,Q,QN,S,X
 F I=1:1 S X=$P($T(STDQ+I),";;",2,99) Q:X=""  S N=$P(X,";"),H=$P($G(@GR@("BLD",BN,"QDEF")),U,I) D
 . S S(N,0)=$P(X,";",2),S(N,"A")=$P(X,";",3),S(N,"B")=$S(H]"":H,1:$P(X,";",4)),S(N,"??")=$P(X,";",5),S(N,"M")="D "_N_"^XPDIQ"
 S CT=0,Q=$NA(@GR@("QUES")),QN=Q F  S QN=$Q(@QN) Q:QN=""  Q:$NA(@QN,$QL(Q))'=Q  D
 . S K="" F I=$QL(Q)+1:1:$QL(QN) S K=K_","_$$SB^ZZKJSON1($QS(QN,I))
 . I $QL(QN)=($QL(Q)+2) S N=$QS(QN,$QL(QN)-1),I=$QS(QN,$QL(QN)) I $D(S(N,I)),S(N,I)=@QN Q
 . D OB^ZZKJSON1("questions"):'CT,V^ZZKJSON1($E(K,2,999),@QN) S CT=1
 S N="" F  S N=$O(S(N)) Q:N=""  S I="" F  S I=$O(S(N,I)) Q:I=""  I '$D(@Q@(N,I)) D OB^ZZKJSON1("questions"):'CT,N^ZZKJSON1($$SB^ZZKJSON1(N)_","_$$SB^ZZKJSON1(I),"null") S CT=1
 D:CT CB^ZZKJSON1
 Q
KFILES ;Kernel files in the build, only where the list is not the usual one
 N A,CT,H,I,S,X
 F X=.4,.401,.402,.403,.5,.84,3.6,3.8,9.2,9.8,19,19.1,101,409.61,771,779.2,870,8989.51,8989.52,8994 S S(X)=""
 F I=1:1:+$G(@TMP@("C")) I @TMP@("C",I)'="FILE",'$D(@TMP@("C",I,2,"child")) S X=$$NUM(@TMP@("C",I)) S:X S(X)=""
 S (A,CT,X)=0 F  S X=$O(@GR@("BLD",BN,"KRN",X)) Q:'X  I $D(@GR@("BLD",BN,"KRN",X,0))#2 S CT=CT+1 S:'$D(S(X)) A=1 K S(X)
 I A!$D(S) D OA^ZZKJSON1("kernelFiles") D  D CA^ZZKJSON1
 . S X=0 F  S X=$O(@GR@("BLD",BN,"KRN",X)) Q:'X  I $D(@GR@("BLD",BN,"KRN",X,0))#2 D V^ZZKJSON1("",X)
 S H=$G(@GR@("BLD",BN,"KRN",0)) I H]"",H'=("^9.67PA^779.2^"_CT) D V^ZZKJSON1("kernelHeader",H)
 Q
NUM(T) ;file number of a type
 N I,X F I=1:1 S X=$P($T(TYPES+I),";;",2,9) Q:X=""  Q:$P(X,";",2)=T
 Q $S(X]"":+X,1:+$P(T,"FILE ",2))
LEFT ;whatever else the build carries
 N CT,K,KEY,R,X
 S CT=0,R=$NA(@GR@("BLD",BN)),K="" F  S K=$O(@R@(K)) Q:K=""  D
 . I "^0^1^4^6.3^KRN^REQB^PRE^INI^INIT^"[(U_K_U) Q
 . D KEEP(R,K,"""BLD"",*,"_$$SB^ZZKJSON1(K))
 S R=GR,K="" F  S K=$O(@R@(K)) Q:K=""  D
 . I "~BLD~RTN~KRN~PKG~VER~MBREQ~ORD~QUES~PRE~INI~INIT~FIA~^DIC~^DD~SEC~UP~IX~KEY~KEYPTR~PGL~DATA~FRV1~FRVL~FRV1K~"[("~"_K_"~") Q
 . D KEEP(R,K,$$SB^ZZKJSON1(K))
 D:CT CB^ZZKJSON1
 Q
KEEP(R,K,KEY) ;
 D OB^ZZKJSON1("nodes"):'CT S CT=1
 I $D(@R@(K))#2 D V^ZZKJSON1(KEY,@R@(K))
 D SUB($NA(@R@(K)),KEY)
 Q
STDQ ;;Kernel's own questions, which the assembler adds by itself
 ;;XPF1;Y;Shall I write over your |FLAG| File;YES;^D REP^XPDH
 ;;XPF2;Y;Want my data |FLAG| yours;YES;^D DTA^XPDH
 ;;XPI1;YO;Want KIDS to INHIBIT LOGONs during the install;NO;^D INHIBIT^XPDH
 ;;XPM1;PO^VA(200,:EM;Enter the Coordinator for Mail Group '|FLAG|';;^D MG^XPDH
 ;;XPO1;Y;Want KIDS to Rebuild Menu Trees Upon Completion of Install;NO;^D MENU^XPDH
 ;;XPZ1;Y;Want to DISABLE Scheduled Options, Menu Options, and Protocols;NO;^D OPT^XPDH
 ;;XPZ2;Y;Want to MOVE routines to other CPUs;NO;^D RTN^XPDH
 ;;
TYPES ;;
 ;;9.8;ROUTINE
 ;;9.2;HELP FRAME
 ;;3.6;BULLETIN
 ;;19.1;SECURITY KEY
 ;;.5;FUNCTION
 ;;.4;PRINT TEMPLATE
 ;;.401;SORT TEMPLATE
 ;;.402;INPUT TEMPLATE
 ;;.403;FORM
 ;;.84;DIALOG
 ;;3.8;MAIL GROUP
 ;;870;HL LOGICAL LINK
 ;;771;HL7 APPLICATION PARAMETER
 ;;101;PROTOCOL
 ;;8994;REMOTE PROCEDURE
 ;;409.61;LIST TEMPLATE
 ;;19;OPTION
 ;;8994.2;REMOTE APPLICATION CRC
 ;;8989.51;PARAMETER DEFINITION
 ;;8989.52;PARAMETER TEMPLATE
 ;;779.2;HLO APPLICATION REGISTRY
 ;;8993;XULM LOCK DICTIONARY
 ;;1.62;POLICY FUNCTION
 ;;1.6;POLICY
 ;;1.61;APPLICATION ACTION
 ;;1.5;ENTITY
 ;;.404;BLOCK
 ;;8989.5;PARAMETER VALUE
 ;;

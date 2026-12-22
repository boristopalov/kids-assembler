ZZKJSON1 ;KIDS ASSEMBLER - JSON writer and file entries ;12/22/2026
 ;;1.0;KIDS ASSEMBLER;;Dec 22, 2026
 Q
 ;=== writer. LV=level, LV(n)=items written at that level
OPEN(FN) ;start an output file
 N POP
 I $D(^TMP("ZZKJ",$J,"ALL",FN)) S ERR="1^"_FN_" is in more than one build. Export those builds separately" Q 0
 S ^TMP("ZZKJ",$J,"ALL",FN)=""
 D OPEN^%ZISH("ZZKJW",DIR,FN,"W") I $G(POP) S ERR="1^Cannot write to "_DIR_FN Q 0
 S CNT=CNT+1,LV=0 U IO
 Q 1
CLOSE D CLOSE^%ZISH("ZZKJW")
 Q
FNAME(TYPE,NAME) ;a safe file name, never used twice
 N I,F,X
 S X=TYPE_"-"_NAME F I=1:1:$L(X) I $E(X,I)'?1(1AN,1"-",1".") S $E(X,I)="_"
 S F=X F I=2:1 Q:'$D(@TMP@("FN",F))  S F=X_"-"_I
 S @TMP@("FN",F)=""
 Q F_".json"
PRE(K) ;comma, new line, indent and key
 I LV W:LV(LV) "," S LV(LV)=LV(LV)+1 W !,$J("",LV*2) W:K]"" $$Q(K),": "
 Q
OB(K) D PRE(K) W "{" S LV=LV+1,LV(LV)=0
 Q
CB S LV=LV-1 W:LV(LV+1) !,$J("",LV*2) W "}" W:'LV !
 Q
OA(K) D PRE(K) W "[" S LV=LV+1,LV(LV)=0
 Q
CA S LV=LV-1 W:LV(LV+1) !,$J("",LV*2) W "]"
 Q
V(K,X) D PRE(K) W $$Q(X)
 Q
N(K,X) ;number, true or null
 D PRE(K) W X
 Q
Q(X) ;quoted JSON string
 N C,I,Y
 I X'["""",X'["\",$$PLAIN(X) Q """"_X_""""
 S Y="" F I=1:1:$L(X) S C=$E(X,I),Y=Y_$S(C="""":"\""",C="\":"\\",$A(C)>31&($A(C)<127):C,1:$$ESC($A(C)))
 Q """"_Y_""""
PLAIN(X) ;1 if only printable ASCII
 N I,R S R=1 F I=1:1:$L(X) I $A(X,I)<32!($A(X,I)>126) S R=0 Q
 Q R
ESC(A) ;\u escape
 N H,I,R S H="0123456789abcdef",R="" F I=1:1:4 S R=$E(H,A#16+1)_R,A=A\16
 Q "\u"_R
SB(K) ;subscript as it is written in a global reference
 N X S X=$NA(X(K)) Q $E(X,3,$L(X)-1)
 ;=== bookkeeping kept for the "internal" section
ADD(S,K,X) ;S=P pieces, H headers, N nodes
 N I S I=$G(@TMP@("I",S))+1,@TMP@("I",S)=I,@TMP@("I",S,I)=K,@TMP@("I",S,I,1)=X
 Q
RAW(R,K,KEY) ;keep node K of root R, and all below it, as is
 N L,N,Q,X
 S N=$NA(@R@(K)),L=$QL(N) D:$D(@N)#2 ADD("N","("_KEY_")",@N)
 S Q=N F  S Q=$Q(@Q) Q:Q=""  Q:$NA(@Q,L)'=N  D
 . N I S X=KEY F I=L+1:1:$QL(Q) S X=X_","_$$SB($QS(Q,I))
 . D ADD("N","("_X_")",@Q)
 Q
INTERN ;write the bookkeeping. Top level headers go first, as in the assembler
 N I,K,R,S,T,X
 S R=$NA(@TMP@("I")) Q:'$D(@R)  D OB("internal")
 F S="P^pieces","H^headers","N^nodes" S T=$E(S) I $D(@R@(T)) D OB($P(S,U,2)) D  D CB
 . K X I T="H" S I=0 F  S I=$O(@R@(T,I)) Q:'I  S K=@R@(T,I) S:K?1.N X(K)=@R@(T,I,1)
 . S K="" F  S K=$O(X(K)) Q:K=""  D N(K,X(K))
 . S I=0 F  S I=$O(@R@(T,I)) Q:'I  S K=@R@(T,I),X=@R@(T,I,1) D
 . . I T="H" D:K'?1.N N(K,X) Q
 . . I X=$C(0) D N(K,"null") Q
 . . D V(K,X)
 D CB K @R
 Q
HDR(KEY,CT,R) ;note the header of a list: entry count and node 0
 D ADD("H",KEY,"["_CT_","_$S($D(@R@(0))#2:$$Q(@R@(0)),1:"null")_"]")
 Q
 ;=== entry of a VistA file
ENT(R,FILE,TYPE,NAME) ;R=closed root of the entry
 N K
 D LAY(FILE),OB(""),V("type",TYPE),V("name",NAME)
 I '($D(@R@(0))#2),$D(@TMP@("L",FILE,0,"P",1)) D
 . S K=-1 F  S K=$O(@R@(K)) Q:K=""  D RAW(R,K,$$SB(K))
 E  D OB("fields"),WALK(FILE,R,"",1),CB I FILE=19,'$D(@R@("U")) D ADD("N","(""U"")",$C(0))
 D INTERN,CB
 Q
WALK(F,R,P,TOP) ;F=file or subfile, P=path so far
 N K,KEY,KIND,ONE
 S K="" F  S K=$O(@R@(K)) Q:K=""  I 'TOP!(K'=-1) D
 . S KEY=P_$$SB(K),ONE=$D(@R@(K))=1,KIND=$G(@TMP@("L",F,K))
 . I ONE,K="^",$$NAMED(F),$P($G(@R@(0)),U)]"" Q
 . I ONE,K="U",TOP,F=19,$D(@R@(0))#2,@R@(K)]"",@R@(K)=$$UP($P(@R@(0),U,2)) Q
 . I ONE,KIND="E" D V(@TMP@("L",F,K,"N"),@R@(K)) Q
 . I ONE,KIND="P",@R@(K)]"",$$PCS(F,R,K,KEY,TOP) Q
 . I KIND="W",$$LINES(R,K,KEY,@TMP@("L",F,K,"N")) Q
 . I KIND="M",$D(@R@(K))=10,$$ISLIST($NA(@R@(K))) D LIST Q
 . D RAW(R,K,KEY)
 Q
ISLIST(L) ;0 if data sits straight on the node of an entry, which FileMan never does
 N I,OK S I=0,OK=1 F  S I=$O(@L@(I)) Q:I=""  I I=+I,$D(@L@(I))#2 S OK=0 Q
 Q OK
LIST ;a multiple; variables come from WALK
 N CT,ID,IX,L,LAST,S,X
 S S=@TMP@("L",F,K,"S"),L=$NA(@R@(K)),(CT,IX,LAST)=0 D LAY(S),OA(@TMP@("L",F,K,"N"))
 S ID="" F  S ID=$O(@L@(ID)) Q:ID=""  D
 . I ID=0,$D(@L@(0))=1 Q
 . S:'(ID=+ID) IX=1 I '(ID=+ID)!($D(@L@(ID))#2) D RAW(L,ID,KEY_","_$$SB(ID)) Q
 . S CT=CT+1 S:ID>LAST LAST=ID
 . D OB("") D:ID'<1 N("#",ID) D:ID<1 V("#",ID) D WALK(S,$NA(@L@(ID)),KEY_","_ID_",",0),CB
 D CA
 S X="^"_@TMP@("L",F,K,"H")_"^"_$S(LAST:LAST,1:"")_"^"_$S(CT:CT,1:"")
 I IX!('($D(@L@(0))#2))!($G(@L@(0))'=X) D HDR(KEY,CT,L)
 Q
LINES(R,K,KEY,NAME) ;word processing as a list of lines. 0 if it is not plain 1..n
 N I,L,N,OK,X
 S L=$NA(@R@(K)) Q:$D(@L)'=10 0  I $D(@L@(0))>1 Q 0
 S OK=1,(I,N)=0 F  S I=$O(@L@(I)) Q:I=""  S N=N+1 I I'=N!($D(@L@(I))'=10)!($D(@L@(I,0))'=1)!($O(@L@(I,""))'=0)!($O(@L@(I,0))]"") S OK=0 Q
 Q:'OK 0
 D OA(NAME) F I=1:1:N D V("",@L@(I,0))
 D CA S X="^^"_N_"^"_N I '($D(@L@(0))#2)!($G(@L@(0))'=X) D HDR(KEY,N,L)
 Q 1
PCS(F,R,K,KEY,TOP) ;a node of ^ pieces. 0 if it must stay raw
 N H,I,L,N,NM,OK,PT,S,SH,V,X
 S V=@R@(K),L=$NA(@TMP@("L",F,K,"P")),N=$L(V,U),PT=K=0&$$NAMED(F),(SH,H)=0,OK=1
 I PT,$P(V,U)=""!'($D(@R@("^"))#2) Q 0
 I TOP,K=0,$P(V,U)="",$D(@L@(1)) Q 0
 F I=1:1:N S X=$P(V,U,I) I X]"",'(PT&(I=1)) D
 . S NM=$G(@L@(I)) I NM="" S H=H+1 Q
 . I $D(@L@(I,"M",X)),'$D(@L@(I,"C",X)) S OK=0 Q
 . I TOP,I=1,K=0,X=NAME S SH=1 Q
 . I $$HIDE(NM,X) Q
 . S SH=1
 I 'OK!'(SH!PT) Q 0
 F I=1:1:N S X=$P(V,U,I) I X]"" D
 . S NM=$G(@L@(I)) I PT,I=1 D V(NM,@R@("^")),ADD("P",KEY_";1",X) Q
 . I NM]"",TOP,I=1,K=0,X=NAME Q
 . I NM]"",'$$HIDE(NM,X) D V(NM,$$SPELL(L,I,X)) Q
 . D ADD("P",KEY_";"_I,X)
 I $P(V,U,N)="" D ADD("P",KEY_";*",N)
 Q 1
SPELL(L,I,X) ;meaning of a code, when it can be turned back
 N M S M=$G(@L@(I,"C",X)) Q:M="" X
 I $D(@L@(I,"C",M))!(@L@(I,"M",M)>1) Q X
 Q M
NAMED(F) ;files whose items are sent by name on a "^" node
 Q F=19.01!(F=101.01)!(F=101.0775)
HIDE(N,X) ;fields nobody needs to read
 I N="CREATOR"!(N["TIMESTAMP")!(N["LAST EDIT") Q 1
 I N["DATE" S N=$P(N,"DATE",2,99) I N["EDIT"!(N["CREAT")!(N["MODIF") Q 1
 Q N="PACKAGE"&(X?1.N)
UP(X) ;upper case, 30 characters
 Q $E($TR(X,"abcdefghijklmnopqrstuvwxyz","ABCDEFGHIJKLMNOPQRSTUVWXYZ"),1,30)
LAY(F) ;where each field of file F is stored, read from this system's data dictionary
 N C,D,I,L,N,P,S,T,X,Z
 S L=$NA(@TMP@("L",F)) Q:$D(@L)  S @L="",D=0
 F  S D=$O(^DD(F,D)) Q:'D  S Z=$G(^DD(F,D,0)),X=$P(Z,U,4) D:X[";"
 . S N=$P(X,";"),P=$P(X,";",2),T=$P(Z,U,2) Q:$TR(P," ")=""!(N="")
 . I P=0 D  Q
 . . S S=+T Q:'S!'$D(^DD(S))  K @L@(N)
 . . S @L@(N)=$S($P($G(^DD(S,.01,0)),U,2)["W":"W",1:"M"),@L@(N,"N")=$P(Z,U),@L@(N,"S")=S,@L@(N,"H")=T
 . I $E(P)="E" K @L@(N) S @L@(N)="E",@L@(N,"N")=$P(Z,U) Q
 . I $D(@L@(N)),@L@(N)'="P" Q
 . S @L@(N)="P" K @L@(N,"P",P) S @L@(N,"P",P)=$P(Z,U)
 . I T["S",$P(Z,U,3)[":" F I=1:1:$L($P(Z,U,3),";") S C=$P($P(Z,U,3),";",I) D:C[":"
 . . S X=$P(C,":",2,99),C=$P(C,":") Q:C=""  S @L@(N,"P",P,"C",C)=X S:X]"" @L@(N,"P",P,"M",X)=$G(@L@(N,"P",P,"M",X))+1
 Q
